import { clampUnitInterval } from "../scalar-arithmetic/scalarArithmetic/clampUnitInterval";

/**
 * Squared distance between segment `p[i]`-`p[j]` and segment `q[k]`-`q[l]`, by
 * Ericson's clamped closest-point parameters; a segment of zero length is read
 * as its point.
 */
export function segmentDistance2(
  p: Float64Array,
  i: number,
  j: number,
  q: Float64Array,
  k: number,
  l: number,
): number {
  const d1x: number = p[j]! - p[i]!;
  const d1y: number = p[j + 1]! - p[i + 1]!;
  const d1z: number = p[j + 2]! - p[i + 2]!;
  const d2x: number = q[l]! - q[k]!;
  const d2y: number = q[l + 1]! - q[k + 1]!;
  const d2z: number = q[l + 2]! - q[k + 2]!;
  const rx: number = p[i]! - q[k]!;
  const ry: number = p[i + 1]! - q[k + 1]!;
  const rz: number = p[i + 2]! - q[k + 2]!;
  const a: number = d1x * d1x + d1y * d1y + d1z * d1z;
  const e: number = d2x * d2x + d2y * d2y + d2z * d2z;
  const f: number = d2x * rx + d2y * ry + d2z * rz;
  let s: number = 0;
  let t: number = 0;
  if (a === 0 && e === 0) {
    s = 0;
    t = 0;
  } else if (a === 0) t = clampUnitInterval(f / e);
  else {
    const c: number = d1x * rx + d1y * ry + d1z * rz;
    if (e === 0) s = clampUnitInterval(-c / a);
    else {
      const b: number = d1x * d2x + d1y * d2y + d1z * d2z;
      const denominator: number = a * e - b * b;
      s =
        denominator > 0 ? clampUnitInterval((b * f - c * e) / denominator) : 0;
      t = (b * s + f) / e;
      if (t < 0) {
        t = 0;
        s = clampUnitInterval(-c / a);
      } else if (t > 1) {
        t = 1;
        s = clampUnitInterval((b - c) / a);
      }
    }
  }
  const x: number = rx + d1x * s - d2x * t;
  const y: number = ry + d1y * s - d2y * t;
  const z: number = rz + d1z * s - d2z * t;
  return x * x + y * y + z * z;
}
