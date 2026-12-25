import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";

/**
 * Write the matrix that turns the rate of a rotation vector into the turning speed, in
 * the axes in which the vector is stated.
 *
 * It is `I + b [v] + c [v]²`, with `b = (1 − cos a) / a²` and `c = (a − sin a) / a³` for
 * the angle `a` in radians, and it is exact for every angle.
 *
 * @reference [mink](https://github.com/kevinzakka/mink): the left Jacobian on SO(3) and
 * series switch below a squared angle of 0.01 (extended by one term here for accuracy
 * below 1e-17, with half-angle evaluation of `b` near zero)
 *
 * @param out Receives nine numbers from `at` on, by rows.
 */
export function leftJacobian(
  x: number,
  y: number,
  z: number,
  out: Float64Array,
  at: number,
): void {
  const square: number = x * x + y * y + z * z;
  const angle: number = Math.sqrt(square);
  const half: number = angle > 0
    ? AutoMovieGeometryMath.sin(angle / 2) / angle
    : 0.5;
  const b: number = 2 * half * half;
  // Series switch at `||v||^2 < 1e-2` rad^2 (`||v|| < 0.1` rad, Solà et al. 2018 /
  // mink): the 5-term even Maclaurin polynomial of `(a - sin a) / a^3` truncates
  // below `(1e-2)^5 / 13! < 2e-20 << Number.EPSILON` across all small rotations.
  const c: number = square < 1e-2
    ? 1 / 6 - square * (1 / 120 - square * (1 / 5_040 - square * (1 / 362_880 - square / 39_916_800)))
    : (angle - AutoMovieGeometryMath.sin(angle)) / (square * angle);
  out[at] = 1 - c * (y * y + z * z);
  out[at + 1] = c * x * y - b * z;
  out[at + 2] = c * x * z + b * y;
  out[at + 3] = c * x * y + b * z;
  out[at + 4] = 1 - c * (x * x + z * z);
  out[at + 5] = c * y * z - b * x;
  out[at + 6] = c * x * z - b * y;
  out[at + 7] = c * y * z + b * x;
  out[at + 8] = 1 - c * (x * x + y * y);
}
