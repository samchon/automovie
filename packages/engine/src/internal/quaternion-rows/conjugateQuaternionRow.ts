import type { IAutoMovieSweepRotation } from "@automovie/interface";

/** Write the inverse of a unit quaternion, its conjugate. */
export function conjugateQuaternionRow(
  q: ArrayLike<number>,
  i: number,
  out: IAutoMovieSweepRotation.IConjugateOut,
  oi: number,
): void {
  const x: number = q[i]!;
  const y: number = q[i + 1]!;
  const z: number = q[i + 2]!;
  out[oi + 3] = q[i + 3]!;
  out[oi] = -x;
  out[oi + 1] = -y;
  out[oi + 2] = -z;
}
