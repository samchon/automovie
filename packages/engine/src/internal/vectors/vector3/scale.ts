import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Multiply each Cartesian coordinate by the supplied scalar.
 *
 * The result is a fresh vector. Each multiplication follows ordinary binary64
 * rounding and overflow.
 */
export function scale(a: IAutoMovieVector3, s: number): IAutoMovieVector3 {
  return { x: a.x * s, y: a.y * s, z: a.z * s };
}
