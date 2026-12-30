/* ===========================================================
   CONFIGURAÇÃO: troque pelo seu número com DDI + DDD (só números)
   Exemplo: 5511987654321
   =========================================================== */
const WHATSAPP = "5531996916719";

// Links do WhatsApp com mensagem pronta
document.querySelectorAll(".js-whatsapp").forEach((el) => {
  const msg = el.dataset.msg || "Olá! Vim pelo site da Ônix.";
  el.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;
  el.target = "_blank";
  el.rel = "noopener";
});

// Menu no celular
const toggle = document.getElementById("navToggle");
const nav = document.getElementById("nav");
toggle.addEventListener("click", () => {
  const open = nav.classList.toggle("is-open");
  toggle.setAttribute("aria-expanded", open);
});
nav.querySelectorAll("a").forEach((a) =>
  a.addEventListener("click", () => {
    nav.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
  })
);

// Alternar entre site avulso e combo de 6 meses
const plans = document.getElementById("plans");
document.querySelectorAll(".switch__btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const mode = btn.dataset.mode;
    document.querySelectorAll(".switch__btn").forEach((b) => {
      const active = b === btn;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", active);
    });
    plans.querySelectorAll("[data-avulso]").forEach((el) => {
      el.textContent = el.dataset[mode];
    });
    plans.querySelector('[data-plan="essencial"]').classList.toggle("plan--off", mode === "combo");
  });
});

// Ano no rodapé
document.getElementById("year").textContent = new Date().getFullYear();

// Abrir os planos já no Combo 6 meses
document.querySelector('.switch__btn[data-mode="combo"]').click();

/* ===========================================================
   HERO COM VÍDEO NO SCROLL (pedra bruta → pedra lapidada)
   - Computador: o vídeo avança e volta conforme o scroll.
   - Celular ou "reduzir movimento": mostra só a imagem final.
   =========================================================== */
(() => {
  const film = document.getElementById("film");
  const stage = document.getElementById("stage");
  const video = document.getElementById("heroVideo");
  const poster = document.getElementById("poster");
  const ring = document.getElementById("ring");
  const bands = [...film.querySelectorAll(".band")].map((el) => {
    const [a, b] = el.dataset.band.split(",").map(Number);
    return { el, a, b, op: -1, k: -1 };
  });

  const VIDEO_URL = "assets/hero-scrub.mp4";
  const VIDEO_BYTES = 5564321; // tamanho real do arquivo (usado se o servidor não informar)

  const isMobile = window.matchMedia("(max-width: 820px), (pointer: coarse)").matches;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function goStatic() {
    film.classList.add("is-static");
    poster.style.backgroundImage = "url('assets/hero-mobile.jpg')";
  }
  if (isMobile || reduce) { goStatic(); return; }

  /* ---------- progresso do scroll (0 a 1) ---------- */
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const smooth = (p, e0, e1) => { const t = clamp((p - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
  function heroProgress() {
    const r = film.getBoundingClientRect();
    const range = film.offsetHeight - window.innerHeight;
    return clamp(-r.top / range, 0, 1);
  }

  /* ---------- legendas ---------- */
  const loadStart = performance.now();
  function updateBands(p) {
    const loadK = clamp((performance.now() - loadStart) / 900, 0, 1);
    bands.forEach((band, i) => {
      const { a, b } = band;
      const f = Math.min(0.03, (b - a) / 3);
      const inOp = i === 0 ? 1 : smooth(p, a, a + f);
      const outOp = i === bands.length - 1 ? 1 : 1 - smooth(p, b - f, b);
      let op = (p >= a - 0.001 || i === 0) ? inOp * outOp : 0;
      let k = clamp((p - a) / Math.min(0.06, (b - a) * 0.4), 0, 1);
      if (i === 0) { k = Math.max(k, loadK); op = Math.min(op, loadK); }
      op = Math.round(op * 1000) / 1000;
      if (Math.abs(op - band.op) > 0.004) { band.el.style.opacity = op; band.op = op; }
      if (Math.abs(k - band.k) > 0.008 || (k === 1 && band.k !== 1)) { band.el.style.setProperty("--k", k.toFixed(3)); band.k = k; }
      const visible = op > 0.05;
      if (band.vis !== visible) { band.el.style.visibility = visible ? "visible" : "hidden"; band.vis = visible; }
    });
    return loadK < 1;
  }

  /* ---------- seek com trava (evita engasgos) ---------- */
  let seekBusy = false, pendingTime = null;
  function requestSeek(t) {
    if (!video.duration) return;
    t = clamp(t, 0, video.duration - 0.05);
    if (seekBusy) { pendingTime = t; return; }
    seekBusy = true;
    video.currentTime = t;
  }
  video.addEventListener("seeked", () => {
    seekBusy = false;
    if (pendingTime !== null) { const t = pendingTime; pendingTime = null; requestSeek(t); }
  });
  video.addEventListener("error", () => { seekBusy = false; pendingTime = null; });

  /* ---------- loop suave que descansa quando para ---------- */
  let target = 0, shown = 0, rafId = null, lastTick = 0, heroOnScreen = true;
  function tick(now) {
    const dt = Math.min(100, now - (lastTick || now));
    lastTick = now;
    shown += (target - shown) * (1 - Math.pow(1 - 0.16, dt / 16.667));
    const loading = updateBands(shown);
    if (Math.abs(target - shown) < 0.0005 && !loading) {
      shown = target; rafId = null; lastTick = 0;
    } else {
      rafId = requestAnimationFrame(tick);
    }
    requestSeek(shown * video.duration);
  }
  function kick() { if (rafId === null && heroOnScreen) rafId = requestAnimationFrame(tick); }
  function onScroll() { target = heroProgress(); kick(); }
  new IntersectionObserver(([e]) => { heroOnScreen = e.isIntersecting; if (heroOnScreen) kick(); }).observe(film);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  target = shown = heroProgress();
  kick();

  /* ---------- carrega o pôster primeiro, depois o vídeo inteiro ---------- */
  poster.style.backgroundImage = "url('assets/hero-poster.jpg')";
  let started = false;
  function startFetch() { if (started) return; started = true; loadVideo().catch(failVideo); }
  const img = new Image();
  img.onload = img.onerror = startFetch;
  img.src = "assets/hero-poster.jpg";
  setTimeout(startFetch, 4000);

  async function loadVideo() {
    const ctrl = new AbortController();
    let watchdog = setTimeout(() => ctrl.abort(), 20000);
    const res = await fetch(VIDEO_URL, { priority: "low", signal: ctrl.signal });
    if (!res.ok) throw new Error("video " + res.status);
    const total = Number(res.headers.get("Content-Length")) || VIDEO_BYTES;
    const reader = res.body.getReader();
    const chunks = [];
    let got = 0, last = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      clearTimeout(watchdog);
      watchdog = setTimeout(() => ctrl.abort(), 20000);
      chunks.push(value);
      got += value.length;
      const now = performance.now();
      if (now - last > 100) { last = now; ring.style.setProperty("--ld", Math.round(126 * (1 - Math.min(1, got / total)))); }
    }
    clearTimeout(watchdog);
    ring.style.setProperty("--ld", 0);
    video.src = URL.createObjectURL(new Blob(chunks, { type: "video/mp4" }));
    video.load();
    video.addEventListener("loadeddata", () => {
      requestSeek(heroProgress() * video.duration);
      stage.classList.add("video-ready");
    }, { once: true });
  }

  // Se o vídeo não carregar, o topo continua bonito com a imagem estática
  function failVideo() {
    stage.classList.add("video-failed");
    poster.style.backgroundImage = "url('assets/hero-ending.jpg')";
  }
})();
