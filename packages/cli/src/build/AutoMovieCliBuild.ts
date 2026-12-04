import { planPageBuildOptions } from "../production/internal/planPageBuildOptions";
import { planPageResolveOptions } from "../production/internal/planPageResolveOptions";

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
   * unless the config names another) as `vite build` does. Like the capture and
   * render draw page, it sets target ES2022 and wraps every CommonJS module
   * (`build.commonjsOptions.strictRequires`) for the SDK's require cycles.
   * If the production can resolve Three, Vite uses that copy for the SDK and
   * the production's modules. To serve the page while authoring, use
   * `pnpm run dev` or `automovie inspect`.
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
  export async function build(
    props: AutoMovieCliBuild.IBuildInput,
  ): Promise<number> {
    if (props.args.length !== 0)
      throw new Error(
        `automovie build takes no arguments; received ${props.args.map((token: string): string => JSON.stringify(token)).join(" ")}. Set build options in vite.config.ts.`,
      );
    const vite: IVite = props.vite as IVite;
    try {
      await vite.build({
        root: props.root,
        resolve: planPageResolveOptions(props.root),
        build: planPageBuildOptions(),
      });
    } catch (error) {
      throw new Error(`automovie build failed in ${props.root}`, {
        cause: error,
      });
    }
    return 0;
  }
}

/*
 * The part of the production's `vite` the command calls, declared
 * structurally so the command loads the production's own Vite at run time.
 */
interface IVite {
  build(config: object): Promise<unknown>;
}
