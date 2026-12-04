import { buildProductionPage } from "../internal/build/buildProductionPage";

/** Node host that bundles a production's own page with its Vite. */
export namespace AutoMovieCliBuild {
  /** Input for bundling a production's page. */
  export interface IBuildInput {
    /** The production's root folder, where its `index.html` lives. */
    root: string;

    /** Arguments after `automovie build`. The command rejects any argument. */
    args: readonly string[];

    /** The production's Vite instance. */
    vite: unknown;
  }

  /**
   * Bundle the production's page with its own Vite configuration.
   *
   * Target ES2022 and wrap CommonJS modules for SDK require cycles. Use the
   * production's copy of Three when it resolves. Based on Astro's Vite build
   * in `packages/astro/src/core/build`.
   *
   * Returns 0 after Vite writes the bundle. Preserves the Vite error as the
   * cause of a failed build.
   */
  export async function build(
    props: AutoMovieCliBuild.IBuildInput,
  ): Promise<number> {
    return buildProductionPage(props);
  }
}
