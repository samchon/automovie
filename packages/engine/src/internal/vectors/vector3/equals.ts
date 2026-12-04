import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Whether two vectors hold the same components, compared exactly; use
 * {@link distance} for a tolerance.
 *
 * @param a The first vector.
 * @param b The second vector.
 * @returns Whether every component equals its counterpart.
 */
export function equals(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return a.x === b.x && a.y === b.y && a.z === b.z;
}
