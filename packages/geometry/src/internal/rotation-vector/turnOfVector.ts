import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";

/**
 * Write the unit quaternion x, y, z, w of a rotation vector in radians.
 *
 * Its length is the angle and may be any, also more than a full turn.
 *
 * @reference mink b47eee4e5b30c3d0c692553b99bc1b2b8417f3ed (Apache-2.0),
 * `src/mink/lie/so3.py`, `SO3.exp`, over plain numbers and with the scalar last.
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
    ? AutoMovieGeometryMath.sin(half) / angle
    : 0.5;
  out[at] = factor * x;
  out[at + 1] = factor * y;
  out[at + 2] = factor * z;
  out[at + 3] = AutoMovieGeometryMath.cos(half);
}
