import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Create a mutable Cartesian vector from its X, Y and Z components.
 *
 * Each omitted component defaults to zero. Supplied numbers are stored
 * directly, and the result is a fresh record.
 */
export function create(
  x: number = 0,
  y: number = 0,
  z: number = 0,
): IAutoMovieVector3 {
  return {
    x,
    y,
    z,
  };
}
