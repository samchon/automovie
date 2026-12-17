import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The distance between two points, by `Math.hypot` of their differences.
 */
export function pointDistance(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}
