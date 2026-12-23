import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  // Share Three prototypes with linked SDK packages.
  resolve: { dedupe: ["three"] },
});
