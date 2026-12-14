import type { IAutoMovieQuaternion } from "@automovie/interface";

import { readQuaternionAngle } from "../readQuaternionAngle";

/**
 * Measure the shortest angle between two unit rotations in radians.
 *
 * The result is from zero through pi. Negating either quaternion leaves its
 * geometric rotation and separation unchanged.
 */
export function angle(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
): number {
  return readQuaternionAngle(a, b);
}
