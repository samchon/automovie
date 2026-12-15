import type { AutoMovieHostBuild } from "../../build/AutoMovieHostBuild";
import { planPageBuildOptions } from "../page/planPageBuildOptions";
import { planPageResolveOptions } from "../page/planPageResolveOptions";

/** Build the production page with its own Vite configuration. */
export async function buildProductionPage(
  props: AutoMovieHostBuild.IBuildInput,
): Promise<void> {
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
}

/** Structural Vite contract for loading the production's copy at runtime. */
interface IVite {
  build(config: object): Promise<unknown>;
}
