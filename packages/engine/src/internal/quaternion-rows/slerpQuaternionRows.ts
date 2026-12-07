import type { IAutoMovieSweepRotation } from "@automovie/interface";

import { QUATERNION_NLERP_DOT_THRESHOLD } from "../rotation/QUATERNION_NLERP_DOT_THRESHOLD";
import { normalizeQuaternionRow } from "./normalizeQuaternionRow";

/** Write the spherical interpolation from `a` to `b` at `t`, along the shorter arc. */
export function slerpQuaternionRows(
  a: ArrayLike<number>,
  ai: number,
  b: ArrayLike<number>,
  bi: number,
  t: number,
  out: IAutoMovieSweepRotation.ISlerpOut,
  oi: number,
): void {
  const ax: number = a[ai]!;
  const ay: number = a[ai + 1]!;
  const az: number = a[ai + 2]!;
  const aw: number = a[ai + 3]!;
  let bx: number = b[bi]!;
  let by: number = b[bi + 1]!;
  let bz: number = b[bi + 2]!;
  let bw: number = b[bi + 3]!;
  let cos: number = ax * bx + ay * by + az * bz + aw * bw;
  if (cos < 0) {
    cos = -cos;
    bx = -bx;
    by = -by;
    bz = -bz;
    bw = -bw;
  }
  if (cos > QUATERNION_NLERP_DOT_THRESHOLD) {
    out[oi] = ax + (bx - ax) * t;
    out[oi + 1] = ay + (by - ay) * t;
    out[oi + 2] = az + (bz - az) * t;
    out[oi + 3] = aw + (bw - aw) * t;
    normalizeQuaternionRow(out, oi);
    return;
  }
  const theta: number = Math.acos(cos);
  const sin: number = Math.sin(theta);
  const wa: number = Math.sin((1 - t) * theta) / sin;
  const wb: number = Math.sin(t * theta) / sin;
  out[oi] = ax * wa + bx * wb;
  out[oi + 1] = ay * wa + by * wb;
  out[oi + 2] = az * wa + bz * wb;
  out[oi + 3] = aw * wa + bw * wb;
}
