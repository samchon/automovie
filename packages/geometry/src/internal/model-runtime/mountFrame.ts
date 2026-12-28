import type {
  IAutoMovieCompilerModelProvider,
  IAutoMovieModelPlace,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IModelMount } from "./IModelMount";
import { prepareMountFrame } from "./prepareMountFrame";

/** Resolve just the selected ancestry. Supplied affordance frames already include their carriers. */
export function mountFrame(
  plan: Pick<IModelMount.IPlan, "id" | "target" | "frame">,
  bones: readonly (({ bone: string } | { id: string }) & {
    parent: string | null; rest: IAutoMovieTransform;
  })[],
  sites: readonly IAutoMovieModelPlace[],
  surface?: IAutoMovieCompilerModelProvider.ISite,
): IAutoMovieTransform {
  return prepareMountFrame(bones, sites)(plan, surface);
}
