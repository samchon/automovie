import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The horizontal distance between two points, metres.
 */
export function plan(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}
