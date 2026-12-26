/**
 * Write the matrix that turns the rate of a rotation vector into the turning speed, in
 * the axes in which the vector is stated, from the turn that the vector makes.
 *
 * It is `I + b [v] + c [v]²`, with `b = (1 − cos a) / a²` and `c = (a − sin a) / a³` for
 * the angle `a` in radians, and it is exact for every angle. With `h = sin(a / 2) / a`,
 * which the turn holds along the vector, `b` is `2 h²` and `sin a / a` is `2 h cos(a / 2)`.
 *
 * @reference [mink](https://github.com/kevinzakka/mink): the left Jacobian on SO(3) and
 * series switch below a squared angle of 0.01 (extended by one term here for accuracy
 * below 1e-17)
 *
 * @param turn Holds from `from` on what `turnOfVector` writes for the same vector.
 * @param out Receives nine numbers from `at` on, by rows. It may be the array of the turn.
 */
export function leftJacobianOfTurn(
  x: number,
  y: number,
  z: number,
  turn: ArrayLike<number>,
  from: number,
  out: Float64Array,
  at: number,
): void {
  const square: number = x * x + y * y + z * z;
  const half: number = square > 0
    ? (turn[from]! * x + turn[from + 1]! * y + turn[from + 2]! * z) / square
    : 0.5;
  const b: number = 2 * half * half;
  // Series switch at `||v||^2 < 1e-2` rad^2 (`||v|| < 0.1` rad, Solà et al. 2018 /
  // mink): the 5-term even Maclaurin polynomial of `(a - sin a) / a^3` truncates
  // below `(1e-2)^5 / 13! < 2e-20 << Number.EPSILON` across all small rotations.
  const c: number = square < 1e-2
    ? 1 / 6 - square * (1 / 120 - square * (1 / 5_040 - square * (1 / 362_880 - square / 39_916_800)))
    : (1 - 2 * half * turn[from + 3]!) / square;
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
