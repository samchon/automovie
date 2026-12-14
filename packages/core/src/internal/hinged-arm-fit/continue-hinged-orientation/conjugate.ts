import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * Conjugation stays linear in the known homogeneous half-angle coefficients.
 */
export function conjugate(value: IAutoMovieQuaternion): IAutoMovieQuaternion {
  return { x: -value.x, y: -value.y, z: -value.z, w: value.w };
}
