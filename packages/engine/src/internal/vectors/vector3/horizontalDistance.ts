import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Measure the distance between two positions in plan, ignoring their
 * heights.
 *
 * @param a The first position, Y up.
 * @param b The second position, in the same frame and unit.
 * @returns The distance in the XZ plane.
 */
export function horizontalDistance(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}
