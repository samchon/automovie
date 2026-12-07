import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBounds } from "./IBounds";
import type { ISurface as IHumanSupportStepPlantsSurface } from "./ISurface";
import { bounds } from "./bounds";

/**
 * Move clear of the nearby deck on the side the step is already taking.
 */
export function outside(
  surface: IHumanSupportStepPlantsSurface,
  sole: readonly IAutoMovieVector3[],
  forward: boolean,
): number {
  const at: IBounds = bounds(surface, sole);
  const half: number = surface.depth / 2;
  if (
    half === Infinity ||
    at.right <= -surface.width / 2 ||
    at.left >= surface.width / 2 ||
    at.front <= -half ||
    at.back >= half
  )
    return 0;
  return forward ? half - at.back : -half - at.front;
}
