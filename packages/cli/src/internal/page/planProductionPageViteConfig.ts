import type { AutoMovieCliProductionPageTypes } from "../../production/AutoMovieCliProductionPageTypes";
import { planPageResolveOptions } from "./planPageResolveOptions";

/** Configure Vite to serve or bundle the written subject page. */
export function planProductionPageViteConfig(
  page: AutoMovieCliProductionPageTypes.PageConfig,
): AutoMovieCliProductionPageTypes.ViteConfig {
  return {
    root: page.folder,
    configFile: page.configFile,
    publicDir: page.publicDir,
    logLevel: "warn",
    clearScreen: false,
    resolve: planPageResolveOptions(page.folder),
    optimizeDeps: { entries: ["index.html"] },
  };
}
