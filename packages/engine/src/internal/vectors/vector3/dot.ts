import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Return the dot product of two vectors in the same Cartesian frame.
 *
 * Multiply corresponding coordinates and add the three products. For unit
 * vectors the mathematical result is the cosine of their angle.
 */
export function dot(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}
