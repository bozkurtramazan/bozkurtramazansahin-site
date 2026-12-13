// Netlify her yayında bunu çalıştırır: content/ klasöründeki yazıları
// ve site ayarlarını public/data/ içine JSON olarak yazar.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { marked } from "marked";

const root = path.dirname(new URL(import.meta.url).pathname);
const blogDir = path.join(root, "content", "blog");
const outDir = path.join(root, "public", "data");
fs.mkdirSync(outDir, { recursive: true });

const day = (d) => {
  if (!d) return "";
  const x = d instanceof Date ? d : new Date(d);
  return isNaN(x) ? String(d) : x.toISOString().slice(0, 10);
};

const posts = fs.existsSync(blogDir)
  ? fs.readdirSync(blogDir).filter((f) => f.endsWith(".md")).map((f) => {
      const { data, content } = matter(fs.readFileSync(path.join(blogDir, f), "utf8"));
      return {
        slug: f.replace(/\.md$/, ""),
        title: data.title || "Başlıksız yazı",
        date: day(data.date),
        summary: data.summary || "",
        color: data.color || "teal",
        cover: data.cover || "",
        html: marked.parse(content),
        title_en: data.title_en || "",
        summary_en: data.summary_en || "",
        html_en: data.body_en ? marked.parse(String(data.body_en)) : "",
      };
    })
  : [];
posts.sort((a, b) => b.date.localeCompare(a.date));

fs.writeFileSync(path.join(outDir, "posts.json"), JSON.stringify(posts));
fs.copyFileSync(path.join(root, "content", "site.json"), path.join(outDir, "site.json"));

// Google için site haritası ve robots.txt
const site = (process.env.URL || "https://bozkurtramazansahin-site.netlify.app").replace(/\/$/, "");
const last = posts[0]?.date || new Date().toISOString().slice(0, 10);
const pages = ["/", "/calisma/katilimci-yonetim/", "/calisma/katilimci-yonetim/simulasyon/"];
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
  .map((p) => `  <url><loc>${site}${p}</loc><lastmod>${last}</lastmod></url>`)
  .join("\n")}\n</urlset>\n`;
fs.writeFileSync(path.join(root, "public", "sitemap.xml"), xml);
fs.writeFileSync(path.join(root, "public", "robots.txt"), `User-agent: *\nDisallow: /admin/\n\nSitemap: ${site}/sitemap.xml\n`);
console.log(`${posts.length} yazı yazıldı.`);
