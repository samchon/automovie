import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Return the displacement from the second vector to the first.
 *
 * Subtract corresponding coordinates in the same frame and unit. The
 * operation returns a fresh vector.
 */
export function subtract(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): IAutoMovieVector3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}
