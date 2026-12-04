import type { AutoMovieCliProductionPageTypes } from "./AutoMovieCliProductionPageTypes";
import { writeProductionModulePage } from "../internal/page/writeProductionModulePage";
import { planProductionPageViteConfig } from "../internal/page/planProductionPageViteConfig";

/** Public operations for generated pages inside a production. */
export namespace AutoMovieCliProductionPage {
  /** Write the page files and return the production paths and cleanup method. */
  export function writeModulePage(
    props: AutoMovieCliProductionPageTypes.WriteProps,
  ): AutoMovieCliProductionPageTypes.WrittenPage {
    return writeProductionModulePage(props);
  }

  /**
   * Plan the Vite config that serves or bundles a written module page.
   *
   * Vite merges the page's Three deduplication with the production's resolver
   * options when the page root can resolve Three.
   */
  export function planViteConfig(
    page: AutoMovieCliProductionPageTypes.PageConfig,
  ): AutoMovieCliProductionPageTypes.ViteConfig {
    return planProductionPageViteConfig(page);
  }
}
