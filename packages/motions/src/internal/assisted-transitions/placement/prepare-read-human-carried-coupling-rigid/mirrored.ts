import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A direction's two ends about an origin.
 */
export function mirrored(
  origin: IAutoMovieVector3,
  d: IAutoMovieVector3,
): number[] {
  const a: IAutoMovieVector3 = AutoMovieCoreVector3.add(origin, d);
  const b: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(origin, d);
  return [a.x, a.y, a.z, b.x, b.y, b.z];
}
