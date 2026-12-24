import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";

/**
 * Write the shortest rotation vector of a unit quaternion, in radians.
 *
 * Its length is at most half a turn. Both signs of a quaternion give the same vector.
 * Only at exactly half a turn, where two opposite vectors are equally short, the
 * signs of `x`, `y` and `z` decide.
 *
 * @reference mink b47eee4e5b30c3d0c692553b99bc1b2b8417f3ed (Apache-2.0),
 * `src/mink/lie/so3.py`, `SO3.log`, over plain numbers and with the scalar last.
 *
 * @param out Receives three numbers from `at` on.
 */
export function vectorOfTurn(
  x: number,
  y: number,
  z: number,
  w: number,
  out: Float64Array,
  at: number,
): void {
  const length: number = Math.sqrt(x * x + y * y + z * z);
  const sign: number = w < 0 ? -1 : 1;
  const factor: number = length > 0
    ? (2 * sign * AutoMovieGeometryMath.atan2(length, sign * w)) / length
    : 2 * sign;
  out[at] = factor * x;
  out[at + 1] = factor * y;
  out[at + 2] = factor * z;
}
