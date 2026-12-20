import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * Create a quaternion for the identity rotation, with zero vector part and
 * scalar part one.
 */
export function identity(): IAutoMovieQuaternion {
  return { x: 0, y: 0, z: 0, w: 1 };
}
