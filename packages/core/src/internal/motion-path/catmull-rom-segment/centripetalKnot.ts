import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The centripetal knot width between two points.
 */
export function centripetalKnot(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): number {
  return Math.sqrt(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z));
}
