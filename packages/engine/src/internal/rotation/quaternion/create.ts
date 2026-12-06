import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * Create a quaternion from its components, stored as given without
 * normalization.
 *
 * @param x The X component of the vector part.
 * @param y The Y component of the vector part.
 * @param z The Z component of the vector part.
 * @param w The scalar part.
 * @returns A fresh record.
 */
export function create(
  x: number,
  y: number,
  z: number,
  w: number,
): IAutoMovieQuaternion {
  return { x, y, z, w };
}
