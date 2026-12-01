import { planPageBuildOptions } from "../../production/internal/planPageBuildOptions";
import type { AutoMovieCliBuild } from "../AutoMovieCliBuild";

/*
 * Run `automovie build`: the production's own Vite `build` at its root, as
 * `vite build` would run it, with `planPageBuildOptions` as the inline
 * configuration. Vite loads the production's config file from `root` and
 * merges the inline `build` member over it, so the production keeps its
 * entry, output folder, base and plugins.
 */
export async function buildProduction(
  props: AutoMovieCliBuild.IBuildInput,
): Promise<number> {
  if (props.args.length !== 0)
    throw new Error(
      `automovie build takes no arguments; received ${props.args.map((token: string): string => JSON.stringify(token)).join(" ")}. Set build options in vite.config.ts.`,
    );
  const vite: IVite = props.vite as IVite;
  try {
    await vite.build({ root: props.root, build: planPageBuildOptions() });
  } catch (error) {
    throw new Error(`automovie build failed in ${props.root}`, {
      cause: error,
    });
  }
  return 0;
}

/*
 * The part of the production's `vite` the command calls, declared
 * structurally so the command loads the production's own Vite at run time.
 */
interface IVite {
  build(config: object): Promise<unknown>;
}
