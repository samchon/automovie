import type { IAutoMovieSweepRotation } from "@automovie/interface";

/** Write a vector rotated by a unit quaternion. */
export function rotateVectorByQuaternionRow(
  q: ArrayLike<number>,
  qi: number,
  v: ArrayLike<number>,
  vi: number,
  out: IAutoMovieSweepRotation.IRotateOut,
  oi: number,
): void {
  const qx: number = q[qi]!;
  const qy: number = q[qi + 1]!;
  const qz: number = q[qi + 2]!;
  const qw: number = q[qi + 3]!;
  const vx: number = v[vi]!;
  const vy: number = v[vi + 1]!;
  const vz: number = v[vi + 2]!;
  const tx: number = 2 * (qy * vz - qz * vy);
  const ty: number = 2 * (qz * vx - qx * vz);
  const tz: number = 2 * (qx * vy - qy * vx);
  out[oi] = vx + qw * tx + (qy * tz - qz * ty);
  out[oi + 1] = vy + qw * ty + (qz * tx - qx * tz);
  out[oi + 2] = vz + qw * tz + (qx * ty - qy * tx);
}
