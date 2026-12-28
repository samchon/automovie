import * as path from "node:path";

import type { AutoMovieHostProductionPage } from "../../production/AutoMovieHostProductionPage";
import type { IProductionPackage } from "../production/imports/IProductionPackage";
import { planPageResolveOptions } from "./planPageResolveOptions";

/**
 * Configure Vite to serve the written subject page.
 *
 * @param packages What the production has installed, for a caller that has
 *   listed it.
 */
export function planProductionPageViteConfig(
  page: AutoMovieHostProductionPage.IPageConfig,
  packages?: readonly IProductionPackage[],
):AutoMovieHostProductionPage.IViteConfig {
  return {
    root: page.folder,
    configFile: page.configFile,
    publicDir: page.publicDir,
    logLevel: "warn",
    clearScreen: false,
    cacheDir: path.join(page.folder, ".vite"),
    resolve: planPageResolveOptions(page.folder, packages),
    optimizeDeps: { entries: [page.entry] },
  };
}
