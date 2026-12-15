import { buildProductionPage } from "../internal/build/buildProductionPage";

/** Node host that bundles a production's own page with its Vite. */
export namespace AutoMovieHostBuild {
  /** Input for bundling a production's page. */
  export interface IBuildInput {
    /** The production's root folder, where its `index.html` lives. */
    root: string;

    /** The production's Vite instance. */
    vite: unknown;
  }

  /**
   * Bundle the production's page with its own Vite configuration.
   *
   * Target ES2022 and wrap CommonJS modules for `@automovie/human`'s require
   * cycle. Use the production's copy of Three when it resolves. Based on
   * Astro's Vite build in `packages/astro/src/core/build`.
   *
   * @param props The production folder, and the
   *   production's `vite`.
   * @throws On a Vite build failure.
   */
  export async function build(
    props: AutoMovieHostBuild.IBuildInput,
  ): Promise<void> {
    return buildProductionPage(props);
  }
}
