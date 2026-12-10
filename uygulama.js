/* Yeni Oyun 7 — çerçevesiz düz JS. Dış kütüphane yok. */
"use strict";

let model = null;
let duzenleModu = false;
let statikModu = false;
let filtre = "tum";
let yuklemeHedefi = null; // {tip, yol}
let bildirimZaman = null;

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s == null ? "" : s)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const medyaYolu = (yol) => encodeURI(String(yol || ""));
const GITHUB_GECMIS = "https://github.com/cankatkayadelen-cmyk/yeni-oyun-7/commits/main/icerik.json";

function yolOku(kok, yol) {
  return yol.split(".").reduce((o, p) => (o == null ? o : o[p]), kok);
}
function yolYaz(kok, yol, deger) {
  const p = yol.split(".");
  let o = kok;
  for (let i = 0; i < p.length - 1; i++) o = o[p[i]];
  o[p[p.length - 1]] = deger;
}
function adAl() {
  let ad = localStorage.getItem("yo7_ad");
  if (!ad) {
    ad = (prompt("Düzenleyen adınız (kayıtlarda görünür):") || "").trim();
    if (!ad) ad = "adsiz";
    localStorage.setItem("yo7_ad", ad);
  }
  return ad;
}
function sifreBasliklari() {
  const s = localStorage.getItem("yo7_sifre");
  return s ? { "X-Duzenleme-Sifresi": s } : {};
}

function bildir(metin, tur, dugme) {
  const k = $("#bildirim");
  k.className = "bildirim" + (tur === "hata" ? " hata" : "");
  k.innerHTML = "<span>" + esc(metin) + "</span>" +
    (dugme ? '<button class="dugme vurgu" id="bildirim-dugme">' + esc(dugme.ad) + "</button>" : "");
  if (dugme) $("#bildirim-dugme").onclick = () => { k.classList.add("gizli"); dugme.is(); };
  clearTimeout(bildirimZaman);
  if (!dugme) bildirimZaman = setTimeout(() => k.classList.add("gizli"), 5000);
}

/* ---------- veri ---------- */
async function icerikYukle() {
  try {
    const r = await fetch("api/icerik", { cache: "no-store" });
    if (r.status === 404) { await statikIcerikYukle(); return; }
    if (!r.ok) throw new Error("İçerik alınamadı (" + r.status + ")");
    model = await r.json();
    statikArayuzAyarla(false);
    ciz();
  } catch (e) {
    if (e instanceof TypeError) { await statikIcerikYukle(); return; }
    throw e;
  }
}

async function statikIcerikYukle() {
  statikArayuzAyarla(true);
  try {
    const r = await fetch("icerik.json", { cache: "no-store" });
    if (!r.ok) throw new Error("icerik.json okunamadı");
    model = await r.json();
    ciz();
  } catch (_) {
    icerikHatasiGoster();
  }
}

function statikArayuzAyarla(statik) {
  statikModu = statik;
  $("#dugme-gecmis").classList.toggle("gizli", statik);
  $("#dugme-duzenle").classList.toggle("gizli", statik);
  $("#github-duzenle").classList.toggle("gizli", !statik);
  $("#github-yukle").classList.toggle("gizli", !statik);
  $("#github-gecmis").classList.toggle("gizli", !statik);
  $("#statik-bilgi").classList.toggle("gizli", !statik);
  $("#alt-mod").textContent = statik ? "GitHub Pages · salt okunur" : "Yalnız yerel ağ · dış bağlantı yok";
}

function icerikHatasiGoster() {
  document.querySelectorAll("main > section").forEach((bolum) => bolum.classList.add("gizli"));
  const kutu = $("#icerik-hatasi");
  kutu.innerHTML = "İçerik dosyası bozuk — " +
    '<a href="' + GITHUB_GECMIS + '" target="_blank" rel="noopener">Geçmiş</a>\'ten son sağlam sürüme dönün.';
  kutu.classList.remove("gizli");
}

async function apiPOST(yol, govde) {
  const r = await fetch(yol, {
    method: "POST",
    headers: Object.assign({ "Content-Type": "application/json" }, sifreBasliklari()),
    body: JSON.stringify(govde),
  });
  if (r.status === 401) {
    const s = prompt("Düzenleme şifresi:");
    if (s == null) return { hata: "Şifre girilmedi" };
    localStorage.setItem("yo7_sifre", s);
    return apiPOST(yol, govde);
  }
  return r.json().then((v) => Object.assign({ _kod: r.status }, v));
}

/* ---------- çizim ---------- */
function galeriHTML(oge, yol) {
  const g = oge.gorsel;
  const ana = g
    ? '<img class="ana" src="' + esc(medyaYolu(g.web)) + '" alt="" data-lightbox="' + yol + '.gorsel">'
    : '<div class="gorsel-yok">Görsel yok — düzenleme modunda yükleyin</div>';
  const varlar = (oge.varyantlar || []).map((v, i) =>
    '<img src="' + esc(medyaYolu(v.kucuk)) + '" alt="varyant" data-lightbox="' + yol + '.varyantlar.' + i + '">').join("");
  return '<div class="galeri">' + ana +
    (varlar ? '<div class="varyantlar">' + varlar + "</div>" : "") +
    '<div class="kart-dugmeler">' +
    '<button class="dugme sade" data-is="ana-degistir" data-yol="' + yol + '">Ana görseli değiştir</button>' +
    '<button class="dugme sade" data-is="varyant-ekle" data-yol="' + yol + '">Varyant ekle</button>' +
    (yol.split(".")[0] !== "diger"
      ? '<button class="dugme tehlike" data-is="oge-kaldir" data-yol="' + yol + '">Kaldır</button>' : "") +
    "</div></div>";
}
function metinHTML(yol, deger, etiket) {
  return "<" + (etiket || "p") + ' data-metin="' + yol + '">' + esc(deger) + "</" + (etiket || "p") + ">";
}

function cizGiris() {
  const g = model.giris;
  $("#giris-ic").innerHTML =
    '<div class="kapak" style="background-image:url(\'' + esc(medyaYolu(g.kapak.web)) + '\')">' +
    '<div class="kapak-metin"><div class="calisma-adi">Çalışma adı</div>' +
    metinHTML("giris.baslik", g.baslik, "h1") +
    metinHTML("giris.tanim", g.tanim) +
    '<div class="kart-dugmeler" style="padding:14px 0 0"><button class="dugme sade" data-is="ana-degistir" data-yol="giris">Kapak görselini değiştir</button></div>' +
    "</div></div>";
}
function cizOyun() {
  $("#oyun-ic").innerHTML = model.oyun.maddeler.map((m, i) =>
    '<div class="madde">' + metinHTML("oyun.maddeler." + i + ".baslik", m.baslik, "h3") +
    metinHTML("oyun.maddeler." + i + ".metin", m.metin) + "</div>").join("");
}
function cizDunya() {
  const d = model.dunya;
  $("#dunya-ic").innerHTML =
    '<div class="dunya-metin">' + d.paragraflar.map((p, i) => metinHTML("dunya.paragraflar." + i, p)).join("") + "</div>" +
    '<div class="dunya-gorseller">' + d.gorseller.map((g, i) =>
      "<figure><img src=\"" + esc(medyaYolu(g.web)) + '" alt="" data-lightbox="dunya.gorseller.' + i + '">' +
      '<div class="kart-dugmeler" style="padding:8px 0 0"><button class="dugme sade" data-is="ana-degistir" data-yol="dunya.gorseller.' + i + '">Görseli değiştir</button></div>' +
      "</figure>").join("") + "</div>";
}
function cizHikayeler() {
  $("#hikaye-notu").textContent = model.hikaye_notu;
  $("#hikaye-ic").innerHTML = model.hikayeler.map((h, i) => {
    const yol = "hikayeler." + i;
    return '<article class="kart">' + galeriHTML(h, yol) +
      '<div class="kart-govde">' +
      "<h3>" + metinHTML(yol + ".ingilizce", h.ingilizce, "span").replace("<span", '<span class="ing"') +
      " · " + metinHTML(yol + ".turkce", h.turkce, "span") + "</h3>" +
      '<div class="ust-bilgi"><span class="rozet sari"><span data-metin="' + yol + '.puan">' + esc(h.puan) + "</span></span>" +
      (h.onerilen ? '<span class="rozet turuncu">önerilen</span>' : "") + "</div>" +
      '<div><div class="alt-baslik">Öncül</div>' + metinHTML(yol + ".oncul", h.oncul) + "</div>" +
      '<div><div class="alt-baslik">Kıyamet</div>' + metinHTML(yol + ".kiyamet", h.kiyamet) + "</div>" +
      '<div><div class="alt-baslik">Neden birlikteler</div>' + metinHTML(yol + ".birliktelik", h.birliktelik) + "</div>" +
      "</div></article>";
  }).join("");
}
function cizKarakterler() {
  const gruplar = ["B", "A", "C"];
  let html = "";
  for (const g of gruplar) {
    const h = model.hikayeler.find((x) => x.id === g);
    const liste = model.karakterler.map((k, i) => [k, i]).filter(([k]) => k.grup === g);
    if (!liste.length) continue;
    html += '<h3 class="grup-baslik">' + esc(h ? h.ingilizce + " · " + h.turkce : g) +
      ' <span class="puan">' + esc(h ? h.puan : "") + "</span></h3>" +
      '<div class="kart-izgara">' + liste.map(([k, i]) => {
        const yol = "karakterler." + i;
        return '<article class="kart">' + galeriHTML(k, yol) +
          '<div class="kart-govde">' +
          "<h3>" + metinHTML(yol + ".isim", k.isim, "span") + "</h3>" +
          '<div class="ust-bilgi"><span class="rozet"><span data-metin="' + yol + '.yas">' + esc(k.yas) + "</span> yaş</span>" +
          metinHTML(yol + ".rol", k.rol, "span") + "</div>" +
          '<div><div class="alt-baslik">Neden dışarı çıkıyor</div>' + metinHTML(yol + ".sebep", k.sebep) + "</div>" +
          '<div><div class="alt-baslik">Diğerleriyle gerilim</div>' + metinHTML(yol + ".gerilim", k.gerilim) + "</div>" +
          '<div class="sir-kutu"><button class="dugme sade" data-is="sir-goster" data-hedef="sir-' + i + '">Sırrı göster</button>' +
          '<div id="sir-' + i + '" class="gizli">' + metinHTML(yol + ".sir", k.sir) + "</div></div>" +
          "</div></article>";
      }).join("") + "</div>";
  }
  $("#karakter-ic").innerHTML = html;
}
const ETIKET_ADLARI = {
  gece: "gece", sis: "yoğun sis", fırtına: "fırtına",
  taşkın: "taşkın anı", gündüz: "yağmurlu gündüz", alacakaranlık: "alacakaranlık",
};
function cizMekanlar() {
  $("#mekan-filtre").innerHTML =
    '<button class="dugme filtre' + (filtre === "tum" ? " aktif" : "") + '" data-is="filtre" data-etiket="tum">Tümü</button>' +
    Object.keys(ETIKET_ADLARI).map((e) =>
      '<button class="dugme filtre' + (filtre === e ? " aktif" : "") + '" data-is="filtre" data-etiket="' + e + '">' +
      ETIKET_ADLARI[e] + "</button>").join("");
  let html = "";
  for (const b of model.bolgeler) {
    const liste = model.mekanlar.map((m, i) => [m, i])
      .filter(([m]) => m.bolge === b && (filtre === "tum" || m.etiket === filtre));
    if (!liste.length) continue;
    html += '<h3 class="grup-baslik">' + esc(b) + "</h3>" +
      '<div class="kart-izgara">' + liste.map(([m, i]) => {
        const yol = "mekanlar." + i;
        return '<article class="kart">' + galeriHTML(m, yol) +
          '<div class="kart-govde">' +
          "<h3>" + metinHTML(yol + ".ad", m.ad, "span") + "</h3>" +
          '<div class="ust-bilgi"><span class="rozet turuncu">' + esc(ETIKET_ADLARI[m.etiket] || m.etiket) + "</span>" +
          (duzenleModu ? '<select data-sec="etiket" data-yol="' + yol + '">' +
            Object.keys(ETIKET_ADLARI).map((e) =>
              '<option value="' + e + '"' + (m.etiket === e ? " selected" : "") + ">" + ETIKET_ADLARI[e] + "</option>").join("") +
            "</select>" +
            '<select data-sec="bolge" data-yol="' + yol + '">' +
            model.bolgeler.map((b) =>
              '<option value="' + esc(b) + '"' + (m.bolge === b ? " selected" : "") + ">" + esc(b) + "</option>").join("") +
            "</select>" : "") + "</div>" +
          metinHTML(yol + ".olay", m.olay) +
          "</div></article>";
      }).join("") + "</div>";
  }
  $("#mekan-ic").innerHTML = html || '<p class="aciklama">Bu filtrede mekân yok.</p>';
}
function cizDiger() {
  const diger = Array.isArray(model.diger) ? model.diger : [];
  $("#diger").classList.toggle("gizli", diger.length === 0);
  $("#menu-diger").classList.toggle("gizli", diger.length === 0);
  $("#diger-ic").innerHTML = diger.map((d, i) =>
    "<figure><img src=\"" + esc(medyaYolu(d.gorsel.kucuk)) + '" alt="" data-lightbox="diger.' + i + '.gorsel">' +
    "<figcaption>" + metinHTML("diger." + i + ".notu", d.notu, "span") + "</figcaption></figure>").join("");
}
function cizAlt() {
  const k = model.son_kayit;
  $("#alt-bilgi").textContent = "Sürüm " + model.surum +
    (statikModu ? " · salt okunur" : (k ? " · son kayıt: " + k.ad + ", " + k.zaman : " · henüz düzenleme yok"));
}
function ciz() {
  $("#icerik-hatasi").classList.add("gizli");
  document.querySelectorAll("main > section").forEach((bolum) => bolum.classList.remove("gizli"));
  cizGiris(); cizOyun(); cizDunya(); cizHikayeler(); cizKarakterler(); cizMekanlar(); cizDiger(); cizAlt();
  duzenleUygula();
}
function duzenleUygula() {
  document.body.classList.toggle("duzenle", duzenleModu);
  $("#dugme-kaydet").classList.toggle("gizli", !duzenleModu);
  $("#dugme-vazgec").classList.toggle("gizli", !duzenleModu);
  $("#dugme-duzenle").classList.toggle("gizli", duzenleModu || statikModu);
  document.querySelectorAll("[data-metin]").forEach((el) => {
    el.contentEditable = duzenleModu ? "true" : "false";
  });
}

/* ---------- düzenleme ---------- */
function metinleriTopla() {
  document.querySelectorAll("[data-metin]").forEach((el) => {
    yolYaz(model, el.dataset.metin, el.innerText.replace(/\s+$/, ""));
  });
  document.querySelectorAll("select[data-sec]").forEach((s) => {
    yolYaz(model, s.dataset.yol + "." + s.dataset.sec, s.value);
  });
}
async function kaydet() {
  metinleriTopla();
  const sonuc = await apiPOST("api/icerik", { icerik: model, duzenleyen: adAl() });
  if (sonuc._kod === 409) {
    bildir("Başkası değiştirdi, yenile.", "hata", { ad: "Yenile", is: () => icerikYukle() });
    return;
  }
  if (sonuc._kod !== 200) { bildir("Kayıt hatası: " + (sonuc.hata || sonuc._kod), "hata"); return; }
  model.surum = sonuc.surum;
  model.son_kayit = sonuc.son_kayit;
  cizAlt();
  bildir("Kaydedildi · " + sonuc.son_kayit.ad + ", " + sonuc.son_kayit.zaman + " · sürüm " + sonuc.surum);
}
function ogeKaldir(yol) {
  const p = yol.split(".");
  const liste = model[p[0]];
  const i = +p[1];
  const oge = liste[i];
  if (!confirm("Öğe kaldırılsın mı? Görselleri Diğer görseller arşivine düşer, silinmez.")) return;
  const arsiv = [oge.gorsel].concat(oge.varyantlar || []).filter(Boolean);
  for (const g of arsiv) {
    model.diger.push({ id: "d" + Date.now() + "_" + model.diger.length, notu: "Arşiv: kaldırılan öğeden (" + (oge.isim || oge.ad || oge.turkce || "öğe") + ").", gorsel: g, varyantlar: [] });
  }
  liste.splice(i, 1);
  ciz();
}
function ogeEkle(listeAdi) {
  const id = "y" + Date.now();
  if (listeAdi === "karakterler") {
    model.karakterler.push({ id, grup: "B", isim: "Yeni karakter", yas: 0, rol: "Rol", sebep: "", gerilim: "", sir: "", gorsel: null, varyantlar: [] });
  } else if (listeAdi === "mekanlar") {
    model.mekanlar.push({ id, ad: "Yeni mekân", bolge: model.bolgeler[0], etiket: "gündüz", olay: "", gorsel: null, varyantlar: [] });
  } else {
    model.hikayeler.push({ id: "Y" + model.hikayeler.length, ingilizce: "New Story", turkce: "Yeni Hikâye", puan: "-", onerilen: false, oncul: "", kiyamet: "", birliktelik: "", gorsel: null, varyantlar: [] });
  }
  ciz();
}

/* ---------- görsel seçme / yükleme ---------- */
function modalAc(HTML) {
  $("#modal-kok .modal-ic").innerHTML = HTML;
  $("#modal-kok").classList.remove("gizli");
}
function modalKapat() { $("#modal-kok").classList.add("gizli"); }

function gorselDugumu(yol) {
  if (yol === "giris") {
    return { oge: null, get: () => model.giris.kapak, set: (g) => { model.giris.kapak = g; } };
  }
  if (yol.indexOf("dunya.gorseller.") === 0) {
    const i = +yol.split(".")[2];
    return { oge: null, get: () => model.dunya.gorseller[i], set: (g) => { model.dunya.gorseller[i] = g; } };
  }
  const oge = yolOku(model, yol);
  return { oge, get: () => oge.gorsel, set: (g) => { oge.gorsel = g; } };
}
function anaDegistirModal(yol) {
  const d = gorselDugumu(yol);
  const varlar = d.oge ? (d.oge.varyantlar || []).map((v, i) =>
    '<img src="' + esc(v.kucuk) + '" alt="" data-is="ana-yap" data-yol="' + yol + '" data-index="' + i + '">').join("") : "";
  modalAc("<h3>Ana görseli değiştir</h3>" +
    "<p class='aciklama'>Varyanta tıkla → ana görsel olur; eski ana görsel varyanta düşer.</p>" +
    '<div class="secim-izgara">' + (varlar || "<p class='aciklama'>Varyant yok.</p>") + "</div>" +
    '<button class="dugme vurgu" data-is="yukle-ana" data-yol="' + yol + '">Yeni görsel yükle</button> ' +
    '<button class="dugme sade" data-is="modal-kapat">Kapat</button>');
}
function dosyaSec(tip, yol) {
  yuklemeHedefi = { tip, yol };
  $("#dosya-secici").value = "";
  $("#dosya-secici").click();
}
async function yukle(file) {
  const r = await fetch("api/yukle", {
    method: "POST",
    headers: Object.assign({
      "Content-Type": file.type || "application/octet-stream",
      "X-Dosya-Adi": file.name,
    }, sifreBasliklari()),
    body: file,
  });
  const v = await r.json().catch(() => ({}));
  if (r.status === 401) {
    const s = prompt("Düzenleme şifresi:");
    if (s != null) { localStorage.setItem("yo7_sifre", s); return yukle(file); }
    return null;
  }
  if (!r.ok) { bildir("Yükleme hatası: " + (v.hata || r.status), "hata"); return null; }
  return v;
}
$("#dosya-secici").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file || !yuklemeHedefi) return;
  const { tip, yol } = yuklemeHedefi;
  yuklemeHedefi = null;
  const g = await yukle(file);
  if (!g) return;
  if (tip === "diger") {
    model.diger.push({ id: "d" + Date.now(), notu: "", gorsel: g, varyantlar: [] });
  } else {
    if (tip === "ana") {
      const d = gorselDugumu(yol);
      const eski = d.get();
      if (d.oge && eski) (d.oge.varyantlar = d.oge.varyantlar || []).push(eski);
      d.set(g);
    } else {
      const oge = yolOku(model, yol);
      (oge.varyantlar = oge.varyantlar || []).push(g);
    }
  }
  modalKapat();
  ciz();
  bildir("Görsel yüklendi.");
});

/* ---------- geçmiş ---------- */
async function gecmisAc() {
  const r = await fetch("api/gecmis", { cache: "no-store" });
  const v = await r.json();
  modalAc("<h3>Geçmiş yedekler</h3>" +
    (v.yedekler.length
      ? v.yedekler.map((y) =>
        '<div class="satir"><span>' + esc(y.zaman) + " · " + esc(y.duzenleyen) + "</span>" +
        '<button class="dugme sade" data-is="geri-al" data-dosya="' + esc(y.dosya) + '">Geri dön</button></div>').join("")
      : "<p class='aciklama'>Henüz yedek yok.</p>") +
    '<div style="margin-top:14px"><button class="dugme sade" data-is="modal-kapat">Kapat</button></div>');
}
async function geriAl(dosya) {
  if (!confirm("Bu yedeğe dönülsün mü? Şimdiki içerik de yedeklenir.")) return;
  const sonuc = await apiPOST("api/geri-al", { dosya, duzenleyen: adAl() });
  if (sonuc._kod !== 200) { bildir("Geri alma hatası: " + (sonuc.hata || sonuc._kod), "hata"); return; }
  modalKapat();
  await icerikYukle();
  bildir("Yedeğe dönüldü · sürüm " + sonuc.surum);
}

/* ---------- lightbox ---------- */
function lightboxAc(yol) {
  const g = yolOku(model, yol);
  if (!g) return;
  $("#lightbox-img").src = medyaYolu(g.web);
  $("#lightbox-orijinal").href = medyaYolu(statikModu ? g.web : g.orijinal);
  $("#lightbox").classList.remove("gizli");
}

/* ---------- olaylar ---------- */
document.addEventListener("click", (e) => {
  const lb = e.target.closest("[data-lightbox]");
  if (lb && !duzenleModu) { lightboxAc(lb.dataset.lightbox); return; }
  if (lb && duzenleModu) { lightboxAc(lb.dataset.lightbox); return; }
  const d = e.target.closest("[data-is]");
  if (!d) return;
  const is = d.dataset.is, yol = d.dataset.yol;
  if (is === "modal-kapat") modalKapat();
  else if (is === "filtre") { filtre = d.dataset.etiket; cizMekanlar(); duzenleUygula(); }
  else if (is === "sir-goster") {
    const h = document.getElementById(d.dataset.hedef);
    h.classList.toggle("gizli");
    d.textContent = h.classList.contains("gizli") ? "Sırrı göster" : "Sırrı gizle";
  }
  else if (is === "ana-degistir") anaDegistirModal(yol);
  else if (is === "ana-yap") {
    const oge = yolOku(model, yol);
    const i = +d.dataset.index;
    const eski = oge.gorsel;
    oge.gorsel = oge.varyantlar[i];
    if (eski) oge.varyantlar[i] = eski; else oge.varyantlar.splice(i, 1);
    modalKapat(); ciz();
  }
  else if (is === "varyant-ekle") dosyaSec("varyant", yol);
  else if (is === "yukle-ana") dosyaSec("ana", yol);
  else if (is === "diger-ekle") dosyaSec("diger", null);
  else if (is === "oge-kaldir") ogeKaldir(yol);
  else if (is === "oge-ekle") ogeEkle(d.dataset.liste);
  else if (is === "geri-al") geriAl(d.dataset.dosya);
});
$("#modal-kok").addEventListener("click", (e) => { if (e.target.id === "modal-kok") modalKapat(); });
$("#lightbox").addEventListener("click", (e) => {
  if (e.target.id === "lightbox" || e.target.closest(".lightbox-kapat")) $("#lightbox").classList.add("gizli");
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { modalKapat(); $("#lightbox").classList.add("gizli"); }
});
$("#dugme-duzenle").addEventListener("click", () => {
  adAl();
  duzenleModu = true;
  ciz();
  bildir("Düzenleme modu açık. Metinler yerinde düzenlenir; kaydetmeyi unutmayın.");
});
$("#dugme-vazgec").addEventListener("click", async () => {
  duzenleModu = false;
  await icerikYukle();
  bildir("Değişiklikler vazgeçildi.");
});
$("#dugme-kaydet").addEventListener("click", kaydet);
$("#dugme-gecmis").addEventListener("click", gecmisAc);

icerikYukle().catch((e) => bildir(e.message, "hata"));
