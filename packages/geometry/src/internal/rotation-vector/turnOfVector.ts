import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";

/**
 * Write the unit quaternion x, y, z, w of a rotation vector in radians.
 *
 * Its length is the angle and may be any, also more than a full turn.
 *
 * @reference [mink](https://github.com/kevinzakka/mink): SO(3) exponential map over
 * scalar-last quaternions
 *
 * @param out Receives four numbers from `at` on.
 */
export function turnOfVector(
  x: number,
  y: number,
  z: number,
  out: Float64Array,
  at: number,
): void {
  const angle: number = Math.sqrt(x * x + y * y + z * z);
  const half: number = angle / 2;
  const factor: number = angle > 0
    ? sinBinary64(half) / angle
    : 0.5;
  out[at] = factor * x;
  out[at + 1] = factor * y;
  out[at + 2] = factor * z;
  out[at + 3] = cosBinary64(half);
}
