/* Juan Pablo Cabellos — portfolio interactions */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- Toast ---------- */
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "status");
  document.body.appendChild(toast);
  let toastTimer;
  function say(msg) {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  }

  /* ---------- Copy email ---------- */
  $$("[data-copy]").forEach(btn => btn.addEventListener("click", async e => {
    e.preventDefault();
    const value = btn.dataset.copy;
    try { await navigator.clipboard.writeText(value); say("Email copied — talk soon ✦"); }
    catch { location.href = "mailto:" + value; }
  }));

  /* ---------- Inspect mode ---------- */
  const toggle = $(".inspect-toggle");
  function setInspect(on) {
    document.body.classList.toggle("inspect", on);
    if (toggle) toggle.setAttribute("aria-pressed", String(on));
    if (on) say("Inspect mode: this site's own design system, annotated. Press I to exit.");
  }
  toggle?.addEventListener("click", () => setInspect(!document.body.classList.contains("inspect")));
  addEventListener("keydown", e => {
    if (e.target.closest("input, textarea, iframe") || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key.toLowerCase() === "i") setInspect(!document.body.classList.contains("inspect"));
    if (e.key === "Escape") { setInspect(false); closeLightbox(); }
  });

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
  }), { threshold: .12 });
  $$(".reveal").forEach(el => io.observe(el));

  /* ---------- Cursor pill over work cards ---------- */
  const pill = $(".cursor-pill");
  if (pill && matchMedia("(hover: hover)").matches) {
    let x = 0, y = 0, cx = 0, cy = 0;
    addEventListener("pointermove", e => { x = e.clientX; y = e.clientY; });
    (function loop() { cx += (x - cx) * .2; cy += (y - cy) * .2; pill.style.left = cx + "px"; pill.style.top = cy + "px"; requestAnimationFrame(loop); })();
    $$("[data-pill]").forEach(el => {
      el.addEventListener("pointerenter", () => { pill.textContent = el.dataset.pill; pill.classList.add("on"); });
      el.addEventListener("pointerleave", () => pill.classList.remove("on"));
    });
  }

  /* ---------- Phone prototype (loads only on click) ---------- */
  const cover = $(".phone-cover");
  cover?.addEventListener("click", () => {
    const frame = document.createElement("iframe");
    frame.src = cover.dataset.src;
    frame.title = "Add Money — live coded prototype";
    frame.loading = "lazy";
    cover.replaceWith(frame);
  });

  /* ---------- Hero playground: chaos -> order ---------- */
  const pg = $(".playground");
  if (pg) {
    const hero = $(".hero");
    const pieces = $$(".piece", pg);
    const btn = $(".pg-btn", pg);
    const state = $(".pg-state b", pg);
    const TOP = 44, PAD = 20, GAP = 12, BOTTOM = 44;
    let mode = "chaos";
    let pos = [];

    // Deterministic "random" so the mess looks designed, not broken.
    let seed = 7;
    const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;

    function sizes() { return pieces.map(p => ({ w: p.offsetWidth, h: p.offsetHeight })); }

    function orderLayout() {
      const W = pg.clientWidth - PAD * 2;
      const s = sizes();
      const rows = [];
      let row = [], rowW = 0;
      s.forEach((sz, i) => {
        const need = row.length ? rowW + GAP + sz.w : sz.w;
        if (need > W && row.length) { rows.push({ items: row, w: rowW }); row = []; rowW = 0; }
        row.push(i); rowW = row.length > 1 ? rowW + GAP + sz.w : sz.w;
      });
      if (row.length) rows.push({ items: row, w: rowW });
      const maxW = Math.max(...rows.map(r => r.w));
      const out = [];
      let y = 0;
      rows.forEach(r => {
        const h = Math.max(...r.items.map(i => s[i].h));
        let x = 0;
        r.items.forEach(i => { out[i] = { x, y: y + (h - s[i].h) / 2, r: 0 }; x += s[i].w + GAP; });
        y += h + GAP;
      });
      const totalH = y - GAP;
      const offX = PAD + (W - maxW) / 2;
      const avail = pg.clientHeight - TOP - BOTTOM;
      const offY = TOP + Math.max(PAD, (avail - totalH) / 2);
      return { pos: out.map(p => ({ x: p.x + offX, y: p.y + offY, r: 0 })), height: totalH + PAD * 2 + TOP + BOTTOM };
    }

    function chaosLayout() {
      seed = 7;
      const s = sizes();
      const W = pg.clientWidth, H = pg.clientHeight;
      return s.map(sz => ({
        x: Math.max(8, rnd() * (W - sz.w - 16)),
        y: TOP + 10 + rnd() * Math.max(10, H - TOP - sz.h - 46),
        r: (rnd() - .5) * 32,
      }));
    }

    function render() {
      pieces.forEach((p, i) => { p.style.transform = `translate(${pos[i].x}px, ${pos[i].y}px) rotate(${pos[i].r}deg)`; });
    }

    function fitHeight() {
      const need = orderLayout().height;
      pg.style.height = Math.max(innerWidth < 600 ? 520 : 460, need) + "px";
    }

    function setMode(m) {
      mode = m;
      pg.classList.toggle("ordered", m === "order");
      hero?.classList.toggle("is-ordered", m === "order");
      btn.innerHTML = m === "order" ? "↺ Mess it up" : "✦ Organize";
      state.textContent = m === "order" ? "aligned" : "chaos";
      pos = m === "order" ? orderLayout().pos : chaosLayout();
      render();
    }

    btn.addEventListener("click", () => setMode(mode === "order" ? "chaos" : "order"));

    // Drag any piece; dragging breaks the order, like real life.
    pieces.forEach((p, i) => {
      p.addEventListener("pointerdown", e => {
        e.preventDefault();
        p.setPointerCapture(e.pointerId);
        p.classList.add("dragging");
        if (mode === "order") {
          mode = "chaos";
          pg.classList.remove("ordered");
          hero?.classList.remove("is-ordered");
          btn.innerHTML = "✦ Organize";
          state.textContent = "chaos";
        }
        const sx = e.clientX - pos[i].x, sy = e.clientY - pos[i].y;
        const move = ev => {
          pos[i] = {
            x: Math.min(pg.clientWidth - p.offsetWidth - 4, Math.max(4, ev.clientX - sx)),
            y: Math.min(pg.clientHeight - p.offsetHeight - 4, Math.max(TOP + 4, ev.clientY - sy)),
            r: pos[i].r * .9,
          };
          p.style.transform = `translate(${pos[i].x}px, ${pos[i].y}px) rotate(${pos[i].r}deg) scale(1.05)`;
        };
        const up = () => {
          p.classList.remove("dragging");
          render();
          p.removeEventListener("pointermove", move);
          p.removeEventListener("pointerup", up);
          p.removeEventListener("pointercancel", up);
        };
        p.addEventListener("pointermove", move);
        p.addEventListener("pointerup", up);
        p.addEventListener("pointercancel", up);
      });
    });

    // Start in chaos, then organize itself once it's on screen: the "aha" without a click.
    pieces.forEach(p => (p.style.transition = "none"));
    fitHeight();
    setMode("chaos");
    requestAnimationFrame(() => pieces.forEach(p => (p.style.transition = "")));
    let auto = false;
    new IntersectionObserver((en, obs) => {
      if (en[0].isIntersecting && !auto) {
        auto = true; obs.disconnect();
        setTimeout(() => { if (mode === "chaos") setMode("order"); }, reduce ? 0 : 1400);
      }
    }, { threshold: .5 }).observe(pg);

    let rt;
    addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { fitHeight(); setMode(mode); }, 150); });
  }

  /* ---------- Case study: reading progress + TOC ---------- */
  const bar = $(".progress span");
  if (bar) {
    addEventListener("scroll", () => {
      const h = document.documentElement;
      bar.style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight)) * 100 + "%";
    }, { passive: true });
  }
  const tocLinks = $$(".toc a");
  if (tocLinks.length) {
    const map = new Map(tocLinks.map(a => [a.getAttribute("href").slice(1), a]));
    const tocObs = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { tocLinks.forEach(a => a.classList.remove("active")); map.get(en.target.id)?.classList.add("active"); }
    }), { rootMargin: "-40% 0px -55% 0px" });
    $$(".chapter").forEach(ch => tocObs.observe(ch));
  }

  /* ---------- Lightbox ---------- */
  const lb = document.createElement("div");
  lb.className = "lightbox";
  lb.innerHTML = "<img alt=''>";
  document.body.appendChild(lb);
  function closeLightbox() { lb.classList.remove("open"); }
  lb.addEventListener("click", closeLightbox);
  $$(".gallery img, .case-cover img").forEach(img => img.addEventListener("click", () => {
    const big = img.dataset.full || img.src;
    lb.firstChild.src = big; lb.firstChild.alt = img.alt; lb.classList.add("open");
  }));
})();
