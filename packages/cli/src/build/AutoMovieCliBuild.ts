import { buildProduction } from "./internal/buildProduction";

/** Node host that bundles a production's own page with its Vite. */
export namespace AutoMovieCliBuild {
  /** Input for bundling a production's page. */
  export interface IBuildInput {
    /** The production's root folder, where its `index.html` lives. */
    root: string;

    /** The arguments after `automovie build`; it takes none. */
    args: readonly string[];

    /** The production's `vite`, whose `build` bundles the page. */
    vite: unknown;
  }

  /**
   * Bundle the production's page: `automovie build`, which the production's
   * `pnpm run build` runs.
   *
   * Use it instead of `vite build`. It calls the production's own Vite `build`
   * with the production's root, so Vite reads the production's
   * `vite.config.*`, `index.html`, `public` folder and output folder (`dist`
   * unless the config names another) as `vite build` does. Over that
   * configuration it sets only the bundling the published SDK needs, the same
   * options the capture and render draw page builds with: target ES2022 and
   * every CommonJS module wrapped (`build.commonjsOptions.strictRequires`),
   * which the SDK's require cycles need. The production's `vite.config.ts`
   * therefore needs no AutoMovie setting. To serve the page while authoring,
   * use `pnpm run dev` or `automovie inspect` instead.
   *
   * Follows `astro build` (withastro/astro `packages/astro/src/core/build`),
   * a framework command that runs Vite's `build` over the project's Vite
   * configuration with the options the framework's own runtime requires.
   *
   * @param props The production folder, the command's arguments and the
   *   production's `vite`.
   * @returns 0 once Vite has written the bundle.
   * @throws If an argument is given, naming it; or if Vite's build fails,
   *   with Vite's error as the cause.
   */
  export function build(
    props: AutoMovieCliBuild.IBuildInput,
  ): Promise<number> {
    return buildProduction(props);
  }
}
