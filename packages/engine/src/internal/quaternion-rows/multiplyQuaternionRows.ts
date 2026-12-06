import type { IAutoMovieSweepRotation } from "@automovie/interface";

/** Write the product `a b`. */
export function multiplyQuaternionRows(
  a: ArrayLike<number>,
  ai: number,
  b: ArrayLike<number>,
  bi: number,
  out: IAutoMovieSweepRotation.IMultiplyOut,
  oi: number,
): void {
  const ax: number = a[ai]!;
  const ay: number = a[ai + 1]!;
  const az: number = a[ai + 2]!;
  const aw: number = a[ai + 3]!;
  const bx: number = b[bi]!;
  const by: number = b[bi + 1]!;
  const bz: number = b[bi + 2]!;
  const bw: number = b[bi + 3]!;
  out[oi] = aw * bx + ax * bw + ay * bz - az * by;
  out[oi + 1] = aw * by - ax * bz + ay * bw + az * bx;
  out[oi + 2] = aw * bz + ax * by - ay * bx + az * bw;
  out[oi + 3] = aw * bw - ax * bx - ay * by - az * bz;
}
