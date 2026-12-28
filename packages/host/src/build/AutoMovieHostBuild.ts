import { buildProductionPage } from "../internal/build/buildProductionPage";
import { createPositionPagePlugin } from "../internal/source-position/createPositionPagePlugin";

/** Node host that bundles a production's own page with its Vite. */
export namespace AutoMovieHostBuild {
  /** Input for bundling a production's page. */
  export interface IBuildInput {
    /** The production's root folder, where its `index.html` lives. */
    root: string;

    /** The production's Vite instance. */
    vite: unknown;

    /**
     * Stops the build before the bundle takes its place. Vite ends its own pass
     * first, and the former bundle stays.
     */
    signal?: AbortSignal;
  }

  /** A Vite plugin that writes positions into the production's sources. */
  export interface IPositionPlugin {
    /** The plugin's name in Vite's messages. */
    name: string;

    /** Before Vite's own transforms, which move the text. */
    enforce: "pre";

    /** Write the positions into one module, or leave it as it is. */
    transform(code: string, id: string): IPositionedSource | undefined;
  }

  /** A module's source with its positions. */
  export interface IPositionedSource {
    /** The source. Every line keeps its number. */
    code: string;

    /** Vite needs no map, since no line moves. */
    map: null;
  }

  /**
   * Bundle the production's page with its own Vite configuration.
   *
   * Target ES2022, and use the production's copy of Three when it resolves.
   * Based on Astro's Vite build in `packages/astro/src/core/build`.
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

  /**
   * Write into each declaration of a production where it stands, so that a
   * finding names its file and line and no author types them.
   *
   * The host's commands and pages do so by themselves. Add this plugin to
   * `vite.config.ts` for the pages that `vite` serves without the host. Where
   * both apply, each position is written once.
   *
   * @param root The production folder.
   */
  export function locateDeclarations(root: string): IPositionPlugin {
    return createPositionPagePlugin(root);
  }
}
