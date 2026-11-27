/*
 * Plain JavaScript (not next.config.ts) on purpose. On older Linux hosts such as Hostinger, Next's native compiler needs
 * GLIBC 2.29+ and can't load, and the WebAssembly fallback fails to compile a TypeScript config. Node.js imports this
 * file directly, with no compile step. The JSDoc types below keep editor checks.
 */
import { DISH_PHOTO_SOURCES } from "./src/lib/menu/photo-sources.mjs";

// "live" only when asked for. Anything else is the demo, and the choice is fixed into the build (see src/lib/config.ts).
const mode = process.env.KAITEN_MODE === "live" ? "live" : "demo";
const supabaseHost = mode === "live" && process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname : null;

/** @type {import("next").NextConfig} */
const nextConfig = {
  // Lets a second build (for example the demo) sit next to the main one locally: NEXT_DIST_DIR=.next-demo.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  env: { KAITEN_MODE: mode },
  images: {
    // Dish photos uploaded from the admin are served from Supabase Storage.
    remotePatterns: supabaseHost ? [{ protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/dish-images/**" }] : [],
  },
  /*
   * The original dish photos are served from this site's /dishes/<id>.webp, proxied to their source (src/lib/menu/photo-sources.mjs).
   * These are "afterFiles" rewrites, so a real file in public/dishes/ with the same name always wins over the proxy.
   */
  async rewrites() {
    return Object.entries(DISH_PHOTO_SOURCES).map(([id, url]) => ({ source: `/dishes/${id}.webp`, destination: url }));
  },
  turbopack: {
    // Pin the root so a stray lockfile higher up the tree is never picked as the workspace root.
    root: import.meta.dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  /*
   * Production builds use webpack (`next build --webpack` in package.json): Turbopack needs Next's native compiler, which
   * requires GLIBC 2.29+, and hosts such as Hostinger run older Linux. This runs the same Tailwind loader as the rule above,
   * as a "pre" loader ahead of Next's own CSS pipeline. It matches on `resource`, not `test`: Next turns its built-in CSS
   * support off when a custom rule's `test` matches .css files.
   */
  webpack(config) {
    config.module.rules.push({ resource: /\.css$/, enforce: "pre", use: [{ loader: "@tailwindcss/turbopack" }] });
    return config;
  },
};

export default nextConfig;
