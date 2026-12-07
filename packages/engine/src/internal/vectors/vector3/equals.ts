import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Compare two vectors' components exactly.
 *
 * Use {@link distance} for a tolerance.
 */
export function equals(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return a.x === b.x && a.y === b.y && a.z === b.z;
}
