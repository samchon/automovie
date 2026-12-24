/**
 * Write the product of two quaternions x, y, z, w: the turn `right` first, then `left`.
 *
 * Unit quaternions give a unit quaternion to rounding, and nothing is normalized.
 *
 * @param out Receives four numbers from `at` on. It may be one of the factors.
 */
export function multiplyTurns(
  left: ArrayLike<number>,
  leftAt: number,
  right: ArrayLike<number>,
  rightAt: number,
  out: Float64Array,
  at: number,
): void {
  const ax: number = left[leftAt]!;
  const ay: number = left[leftAt + 1]!;
  const az: number = left[leftAt + 2]!;
  const aw: number = left[leftAt + 3]!;
  const bx: number = right[rightAt]!;
  const by: number = right[rightAt + 1]!;
  const bz: number = right[rightAt + 2]!;
  const bw: number = right[rightAt + 3]!;
  out[at] = aw * bx + bw * ax + ay * bz - az * by;
  out[at + 1] = aw * by + bw * ay + az * bx - ax * bz;
  out[at + 2] = aw * bz + bw * az + ax * by - ay * bx;
  out[at + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
