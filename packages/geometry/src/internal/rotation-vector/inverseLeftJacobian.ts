import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";

/**
 * Write the matrix that turns a turning speed into the rate of the rotation vector, in
 * the axes in which the vector is stated.
 *
 * It is `I − [v] / 2 + e [v]²`, with `e = (1 − (a / 2) cot(a / 2)) / a²` for the angle
 * `a` in radians. It is exact below a full turn, half a turn included. At a full turn
 * no vector follows the turning speed, and the entries are not finite.
 *
 * @reference mink b47eee4e5b30c3d0c692553b99bc1b2b8417f3ed (Apache-2.0),
 * `src/mink/lie/so3.py`, `SO3.ljacinv`: the form, and the switch to the series below
 * a squared angle of 0.01, with one more term.
 *
 * @param out Receives nine numbers from `at` on, by rows.
 */
export function inverseLeftJacobian(
  x: number,
  y: number,
  z: number,
  out: Float64Array,
  at: number,
): void {
  const square: number = x * x + y * y + z * z;
  const half: number = Math.sqrt(square) / 2;
  const e: number = square < 1e-2
    ? 1 / 12 + square * (1 / 720 + square * (1 / 30_240 + square * (1 / 1_209_600 + square / 47_900_160)))
    : (1 - (half * AutoMovieGeometryMath.cos(half)) / AutoMovieGeometryMath.sin(half)) / square;
  out[at] = 1 - e * (y * y + z * z);
  out[at + 1] = e * x * y + z / 2;
  out[at + 2] = e * x * z - y / 2;
  out[at + 3] = e * x * y - z / 2;
  out[at + 4] = 1 - e * (x * x + z * z);
  out[at + 5] = e * y * z + x / 2;
  out[at + 6] = e * x * z + y / 2;
  out[at + 7] = e * y * z - x / 2;
  out[at + 8] = 1 - e * (x * x + y * y);
}
