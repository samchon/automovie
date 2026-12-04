import { planPageBuildOptions } from "../page/planPageBuildOptions";
import { planPageResolveOptions } from "../page/planPageResolveOptions";
import { AutoMovieCliBuild } from "../../build/AutoMovieCliBuild";

/** Build the production page with its own Vite configuration. */
export async function buildProductionPage(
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

/**
 * The part of the production's `vite` the command calls, declared
 * structurally so the command loads the production's own Vite at run time.
 */
interface IVite {
  build(config: object): Promise<unknown>;
}
