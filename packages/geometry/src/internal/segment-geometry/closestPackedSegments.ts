import { segmentFromEndpoints } from "./segmentFromEndpoints";
import { segmentShare } from "./segmentShare";
import { solveClosestSegmentParameters } from "./solveClosestSegmentParameters";

/**
 * The closest points of segment `p[i]`-`p[j]` and segment `q[k]`-`q[l]`, read
 * from packed coordinates (Ericson 2005, section 5.1.9,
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
 * @param kind An edge pair excludes a segment collapsed to a point. Keep
 *   its shares for the point query. Only the exceptional scaled solve allocates.
 * @returns The squared distance, or Infinity for an excluded edge pair.
 */
export function closestPackedSegments(
  p: Float64Array,
  i: number,
  j: number,
  q: Float64Array,
  k: number,
  l: number,
  shares: Float64Array,
  kind: "segments" | "edges" = "segments",
): number {
  const bx = p[j], ax = p[i], by = p[j + 1], ay = p[i + 1], bz = p[j + 2], az = p[i + 2];
  const dx = q[l], cx = q[k], dy = q[l + 1], cy = q[k + 1], dz = q[l + 2], cz = q[k + 2];
  const ux: number = bx - ax, uy = by - ay, uz = bz - az;
  const vx: number = dx - cx, vy = dy - cy, vz = dz - cz;
  const rx = ax - cx, ry = ay - cy, rz = az - cz;
  const a: number = ux * ux + uy * uy + uz * uz;
  const e: number = vx * vx + vy * vy + vz * vz;
  const f: number = vx * rx + vy * ry + vz * rz;
  let product: number = 0;
  let s: number = 0;
  let t: number = 0;
  if (a === 0) t = segmentShare(f, e);
  else {
    const c: number = ux * rx + uy * ry + uz * rz;
    if (e === 0) s = segmentShare(-c, a);
    else {
      const b: number = ux * vx + uy * vy + uz * vz;
      product = a * e;
      s = segmentShare(b * f - c * e, product - b * b);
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
  const square: number = x * x + y * y + z * z;
  if (kind === "segments") return square;

  // An exactly collapsed span has three zero components. Its squared
  // length alone can also vanish on a short, nonzero edge.
  const first: boolean = ux === 0 && uy === 0 && uz === 0;
  const second: boolean = vx === 0 && vy === 0 && vz === 0;
  const regular: boolean = first || second
    ? (first || (a > 0 && a < Infinity)) && (second || (e > 0 && e < Infinity))
    : product > 0 && product < Infinity;
  if (regular && square < Infinity &&
      (square > 0 || s !== 0 || t !== 0 || (rx === 0 && ry === 0 && rz === 0)))
    return first || second ? Infinity : square;

  // Rescale from the original endpoints before recomputing the witness.
  const pair = solveClosestSegmentParameters(
    segmentFromEndpoints({ x: ax, y: ay, z: az }, { x: bx, y: by, z: bz }),
    segmentFromEndpoints({ x: cx, y: cy, z: cz }, { x: dx, y: dy, z: dz }),
  );
  s = pair?.s ?? 0;
  shares[0] = s;
  t = pair?.t ?? 0;
  shares[1] = t;

  if (first || second) return Infinity;
  const mx = rx + s * ux - t * vx;
  const my = ry + s * uy - t * vy;
  const mz = rz + s * uz - t * vz;
  return mx * mx + my * my + mz * mz;
}
