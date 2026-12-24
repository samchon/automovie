/**
 * Write a vector turned by a unit quaternion x, y, z, w.
 *
 * @param out Receives three numbers from `at` on.
 */
export function turnVector(
  turn: ArrayLike<number>,
  turnAt: number,
  x: number,
  y: number,
  z: number,
  out: Float64Array,
  at: number,
): void {
  const a: number = turn[turnAt]!;
  const b: number = turn[turnAt + 1]!;
  const c: number = turn[turnAt + 2]!;
  const w: number = turn[turnAt + 3]!;
  const tx: number = 2 * (b * z - c * y);
  const ty: number = 2 * (c * x - a * z);
  const tz: number = 2 * (a * y - b * x);
  out[at] = x + w * tx + b * tz - c * ty;
  out[at + 1] = y + w * ty + c * tx - a * tz;
  out[at + 2] = z + w * tz + a * ty - b * tx;
}
