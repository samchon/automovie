import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Whether two joint angle vectors agree to rounding. */
export function sameAngles(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): boolean {
  return AutoMovieCoreVector3.distance(a, b) <= 1e-9;
}
