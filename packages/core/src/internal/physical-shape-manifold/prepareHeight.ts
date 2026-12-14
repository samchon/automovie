import type { IAutoMovieVector3 } from "@automovie/interface";

import { powBinary64 } from "../binary64/binary64Operations";

const LOW_SCALE: number = powBinary64(2, -511);
const HIGH_SCALE: number = powBinary64(2, 511);

/*
 * The height along `n` at which the line through `p` along `n` meets a feature:
 * its plane for three or more points, the segment's line for two, the point's
 * own height for one.
 */
export function prepareHeight(
  feature: readonly IAutoMovieVector3[],
  n: IAutoMovieVector3,
): (p: IAutoMovieVector3) => number {
  const first: IAutoMovieVector3 = feature[0]!;
  const fx: number = first.x;
  const fy: number = first.y;
  const fz: number = first.z;
  const nx: number = n.x;
  const ny: number = n.y;
  const nz: number = n.z;
  let bx: number = 0;
  let by: number = 0;
  let bz: number = 0;
  let area: number = 0;
  const count: number = feature.length;
  for (let i: number = 1; i < count; i++) {
    const pi: IAutoMovieVector3 = feature[i]!;
    const ax: number = pi.x - fx;
    const ay: number = pi.y - fy;
    const az: number = pi.z - fz;
    for (let j: number = i + 1; j < count; j++) {
      const pj: IAutoMovieVector3 = feature[j]!;
      const cx: number = pj.x - fx;
      const cy: number = pj.y - fy;
      const cz: number = pj.z - fz;
      const mx: number = ay * cz - az * cy;
      const my: number = az * cx - ax * cz;
      const mz: number = ax * cy - ay * cx;
      const mLen: number = vecLen(mx, my, mz);
      if (mLen > area) {
        area = mLen;
        bx = mx;
        by = my;
        bz = mz;
      }
    }
  }
  const facing: number = bx * nx + by * ny + bz * nz;
  if (area > 0 && Math.abs(facing) > 0)
    return (p: IAutoMovieVector3): number =>
      (bx * (fx - p.x) + by * (fy - p.y) + bz * (fz - p.z)) / facing;
  if (count >= 2) {
    // A segment: the point of the segment whose projection is nearest p's.
    let far: IAutoMovieVector3 = first;
    let farLen: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const q: IAutoMovieVector3 = feature[i]!;
      const qLen: number = vecLen(q.x - fx, q.y - fy, q.z - fz);
      if (qLen > farLen) {
        far = q;
        farLen = qLen;
      }
    }
    const low: number = fx * nx + fy * ny + fz * nz;
    const ox: number = fx - nx * low;
    const oy: number = fy - ny * low;
    const oz: number = fz - nz * low;
    const farDot: number = far.x * nx + far.y * ny + far.z * nz;
    const dx: number = far.x - nx * farDot - ox;
    const dy: number = far.y - ny * farDot - oy;
    const dz: number = far.z - nz * farDot - oz;
    const length: number = dx * dx + dy * dy + dz * dz;
    const rise: number = farDot - low;
    return (p: IAutoMovieVector3): number => {
      const pDot: number = p.x * nx + p.y * ny + p.z * nz;
      const s: number =
        length > 0
          ? Math.max(
              0,
              Math.min(
                1,
                ((p.x - nx * pDot - ox) * dx +
                  (p.y - ny * pDot - oy) * dy +
                  (p.z - nz * pDot - oz) * dz) /
                  length,
              ),
            )
          : 0;
      return low + s * rise;
    };
  }
  const alone: number = fx * nx + fy * ny + fz * nz;
  return (): number => alone;
}

function vecLen(x: number, y: number, z: number): number {
  const largest: number = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
  return largest > 0 && (largest < LOW_SCALE || largest > HIGH_SCALE)
    ? Math.hypot(x, y, z)
    : Math.sqrt(x * x + y * y + z * z);
}
