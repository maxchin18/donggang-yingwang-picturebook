// 大手攜小手：東港迎王平安祭典～十三道程序｜影片（HLS）＋ 繪本翻頁
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ---------- 影片：點了才載入；Safari 原生 HLS，其他用 hls.js，都不行就播 720p MP4 ----------
  const video = $('#video'), big = $('.bigplay'), player = $('.player');
  const HLS = 'video/master.m3u8', MP4 = 'video/donggang-yingwang-720p.mp4';
  let ready = null;
  function load() {
    if (ready) return ready;
    ready = new Promise((res) => {
      const meta = () => video.addEventListener('loadedmetadata', () => res(), { once: true });
      if (window.Hls && Hls.isSupported()) {
        const h = new Hls({ capLevelToPlayerSize: true, startLevel: -1 });
        h.loadSource(HLS); h.attachMedia(video);
        h.on(Hls.Events.MANIFEST_PARSED, () => res());
        h.on(Hls.Events.ERROR, (_, d) => { if (d.fatal) { h.destroy(); meta(); video.src = MP4; } });
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) { meta(); video.src = HLS; }
      else { meta(); video.src = MP4; }
    });
    return ready;
  }
  async function playAt(t, scroll) {
    if (scroll) {
      const r = player.getBoundingClientRect();
      if (r.top < 60 || r.bottom > innerHeight) player.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    big.classList.add('hide');
    await load();
    if (t != null) video.currentTime = t;
    try { await video.play(); } catch (_) { video.controls = true; big.classList.remove('hide'); } // 被擋就讓使用者再按一次
  }
  // 還沒播之前只顯示封面＋大播放鈕（沒有 JS 時保留原生控制列）
  video.controls = false;
  big.addEventListener('click', () => playAt(null));
  video.addEventListener('play', () => { big.classList.add('hide'); video.controls = true; });
  $$('[data-play]').forEach((a) => a.addEventListener('click', () => playAt(null)));
  $$('button[data-time]').forEach((b) => b.addEventListener('click', (e) => {
    e.preventDefault();
    playAt(parseFloat(b.dataset.time), !b.classList.contains('chap'));
  }));
  // 正在播哪一段
  const chaps = $$('.chap'), times = chaps.map((c) => parseFloat(c.dataset.time));
  let lastOn = -1;
  video.addEventListener('timeupdate', () => {
    let k = 0;
    for (let i = 0; i < times.length; i++) if (video.currentTime + 0.25 >= times[i]) k = i;
    if (k !== lastOn) { chaps.forEach((c, i) => c.classList.toggle('on', i === k)); lastOn = k; }
  });

  // ---------- 繪本翻頁 ----------
  const pages = $$('.page'), thumbs = $$('.thumb'), cur = $('.counter .cur');
  const prev = $('.nav.prev'), next = $('.nav.next'), book = $('#book');
  let idx = 0;
  function show(k, dir = 0, updateHash = true) {
    idx = Math.max(0, Math.min(pages.length - 1, k));
    pages.forEach((p, j) => {
      const on = j === idx;
      p.classList.toggle('on', on);
      if (on) p.style.setProperty('--dx', `${dir * 40}px`);
    });
    thumbs.forEach((t, j) => { t.classList.toggle('on', j === idx); t.setAttribute('aria-current', j === idx ? 'true' : 'false'); });
    cur.textContent = idx + 1;
    prev.disabled = idx === 0; next.disabled = idx === pages.length - 1;
    [idx + 1, idx - 1].forEach((j) => { const im = pages[j] && $('img', pages[j]); if (im) im.loading = 'eager'; });
    if (updateHash) history.replaceState(null, '', `#p${idx + 1}`);
  }
  const go = (d) => show(idx + d, d);
  prev.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  thumbs.forEach((t) => t.addEventListener('click', () => {
    show(parseInt(t.dataset.n, 10) - 1);
    const r = $('.reader').getBoundingClientRect();
    if (r.top < 0 || r.top > innerHeight * 0.5) $('.reader').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  // 鍵盤 ← →（繪本區塊在畫面上時）
  let bookVisible = false;
  new IntersectionObserver(([e]) => { bookVisible = e.isIntersecting; }, { threshold: 0.25 }).observe(book);
  addEventListener('keydown', (e) => {
    if (!bookVisible || e.altKey || e.ctrlKey || e.metaKey || $('.lightbox').open) return;
    if (/^(INPUT|TEXTAREA|VIDEO)$/.test(document.activeElement.tagName)) return;
    if (e.key === 'ArrowRight') { go(1); e.preventDefault(); }
    if (e.key === 'ArrowLeft') { go(-1); e.preventDefault(); }
  });
  // 手機左右滑
  let sx = null, sy = null, swiped = false;
  $('.pages').addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { sx = e.clientX; sy = e.clientY; } });
  $('.pages').addEventListener('pointerup', (e) => {
    if (sx == null) return;
    const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) { go(dx < 0 ? 1 : -1); swiped = true; setTimeout(() => { swiped = false; }, 350); }
  });
  // 網址 #p3 直接開第 3 頁（十三道程序卡片也用這個）
  function fromHash(scroll) {
    const m = location.hash.match(/^#p(\d{1,2})$/);
    if (!m) return false;
    show(parseInt(m[1], 10) - 1, 0, false);
    if (scroll) book.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return true;
  }
  addEventListener('hashchange', () => fromHash(true));
  $$('.proc-link').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    show(parseInt(a.dataset.n, 10) - 1);
    book.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  if (!fromHash(true)) show(0, 0, false);

  // ---------- 放大看插圖 ----------
  const lb = $('.lightbox'), lbImg = $('img', lb);
  function zoom(page) {
    const im = $('img', page);
    lbImg.src = im.currentSrc || im.src; lbImg.alt = im.alt;
    lb.showModal();
  }
  $$('.page-fig').forEach((f) => f.addEventListener('click', () => { if (!swiped) zoom(f.closest('.page')); }));
  $('.lb-close').addEventListener('click', () => lb.close());
  lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });

  // ---------- 背景動畫：右上角可暫停；系統設定「減少動態效果」時預設暫停 ----------
  const mbtn = $('.motion');
  function setStill(v, save) {
    document.documentElement.classList.toggle('still', v);
    mbtn.setAttribute('aria-pressed', String(!v));
    $('span', mbtn).textContent = v ? '▶' : '❚❚';
    mbtn.title = v ? '播放背景動畫' : '暫停背景動畫';
    if (save) try { localStorage.setItem('bg-still', v ? '1' : '0'); } catch (_) { /* 無痕模式 */ }
  }
  let saved = null;
  try { saved = localStorage.getItem('bg-still'); } catch (_) { /* 無痕模式 */ }
  setStill(saved == null ? matchMedia('(prefers-reduced-motion: reduce)').matches : saved === '1', false);
  mbtn.addEventListener('click', () => setStill(!document.documentElement.classList.contains('still'), true));

  // ---------- 上方選單：目前在哪一區 ----------
  const links = $$('.topbar nav a');
  const secs = links.map((a) => $(a.getAttribute('href')));
  const navObs = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (e.isIntersecting) links.forEach((a, i) => a.classList.toggle('on', secs[i] === e.target));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  secs.forEach((s) => s && navObs.observe(s));
})();
