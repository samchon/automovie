import { segmentShare } from "./segmentShare";

/**
 * The closest points of segment `p[i]`-`p[j]` and segment `q[k]`-`q[l]`, read
 * from packed coordinates without allocating (Ericson 2005, section 5.1.9,
 * `ClosestPtSegmentSegment`, as FCL ae86ecde7880 `closestPtSegmentSegment`
 * applies it). Parallel segments take the first one's start and a segment of
 * no length is read as its point.
 *
 * `solveClosestSegmentParameters` is the scaled form for unbounded coordinates
 * and nearly parallel spans; this one serves inner loops over meshes and cords.
 *
 * @reference [FCL](https://github.com/flexible-collision-library/fcl): the closest
 * points of two segments
 * @param shares Receives the shares along the two segments, each 0 to 1.
 * @returns The squared distance between the two points.
 */
export function closestPackedSegments(
  p: Float64Array,
  i: number,
  j: number,
  q: Float64Array,
  k: number,
  l: number,
  shares: Float64Array,
): number {
  const ux: number = p[j]! - p[i]!;
  const uy: number = p[j + 1]! - p[i + 1]!;
  const uz: number = p[j + 2]! - p[i + 2]!;
  const vx: number = q[l]! - q[k]!;
  const vy: number = q[l + 1]! - q[k + 1]!;
  const vz: number = q[l + 2]! - q[k + 2]!;
  const rx: number = p[i]! - q[k]!;
  const ry: number = p[i + 1]! - q[k + 1]!;
  const rz: number = p[i + 2]! - q[k + 2]!;
  const a: number = ux * ux + uy * uy + uz * uz;
  const e: number = vx * vx + vy * vy + vz * vz;
  const f: number = vx * rx + vy * ry + vz * rz;
  let s: number = 0;
  let t: number = 0;
  if (a === 0) t = segmentShare(f, e);
  else {
    const c: number = ux * rx + uy * ry + uz * rz;
    if (e === 0) s = segmentShare(-c, a);
    else {
      const b: number = ux * vx + uy * vy + uz * vz;
      s = segmentShare(b * f - c * e, a * e - b * b);
      t = (b * s + f) / e;
      if (t < 0) {
        t = 0;
        s = segmentShare(-c, a);
      } else if (t > 1) {
        t = 1;
        s = segmentShare(b - c, a);
      }
    }
  }
  shares[0] = s;
  shares[1] = t;
  const x: number = rx + ux * s - vx * t;
  const y: number = ry + uy * s - vy * t;
  const z: number = rz + uz * s - vz * t;
  return x * x + y * y + z * z;
}
