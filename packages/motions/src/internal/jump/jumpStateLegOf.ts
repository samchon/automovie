import type { IAutoMovieResolvedBone } from "@automovie/interface";

import type { IJumpStateLeg } from "./IJumpStateLeg";

/**
 * One leg's achieved geometry of its resolved foot and lower leg.
 */
export function jumpStateLegOf(
  foot: IAutoMovieResolvedBone,
  lower: IAutoMovieResolvedBone,
): IJumpStateLeg {
  return {
    point: foot.worldPosition,
    rotation: foot.worldRotation,
    bend: lower.worldPosition,
  };
}
