import { writeSineCosine } from "../binary64/binary64Operations";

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
  // The cosine has its place at once, and the sine stands for a moment where z belongs.
  writeSineCosine(angle / 2, out, at + 2);
  const factor: number = angle > 0
    ? out[at + 2]! / angle
    : 0.5;
  out[at] = factor * x;
  out[at + 1] = factor * y;
  out[at + 2] = factor * z;
}
