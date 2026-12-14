import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * Return the Hamilton product of two quaternions.
 *
 * For rotations, the right operand acts first. Unit inputs produce a unit
 * rotation to rounding, and the result is fresh.
 */
export function multiply(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  return {
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  };
}
