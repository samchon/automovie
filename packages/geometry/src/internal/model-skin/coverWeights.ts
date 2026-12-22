import type { IAutoMoviePhysicalHullFaces, IAutoMovieVector3 } from "@automovie/interface";

import { prepareReadPhysicalHullFacesPoint } from "../convex-hull/physical-hull/prepareReadPhysicalHullFacesPoint";
import type { IQuadraticEdge } from "../quadratic-program/IQuadraticEdge";
import { closestPreparedSegmentPoints } from "../segment-geometry/closestPreparedSegmentPoints";
import { prepareClosestSegment } from "../segment-geometry/prepareClosestSegment";
import { solveCoverHeat } from "./solveCoverHeat";

// Pinocchio-autorig 14fe424b0842 AttachWeights/AttachWeights.cpp:157-184,
// Pinocchio/mesh.cpp:132-147. Apply the bounding-box scale to differences
// only. The common translation cancels from all heat and visibility terms.
export function coverWeights(
  hull: IAutoMoviePhysicalHullFaces.IHull,
  triangles: readonly number[],
  bars: readonly [IAutoMovieVector3, IAutoMovieVector3][],
): Float64Array[] {
  const points = hull.vertices;
  const n: number = points.length;
  const first: IAutoMovieVector3 = points[0]!;
  let minX: number = first.x;
  let minY: number = first.y;
  let minZ: number = first.z;
  let maxX: number = first.x;
  let maxY: number = first.y;
  let maxZ: number = first.z;
  for (let i: number = 1; i < n; ++i) {
    const p: IAutoMovieVector3 = points[i]!;
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }
  const unit: number = 0.9 / Math.max(maxX - minX, maxY - minY, maxZ - minZ);
  const normals: Float64Array = new Float64Array(3 * n);
  const areas: Float64Array = new Float64Array(n);
  const diagonal: Float64Array = new Float64Array(n);
  const rows: Array<Map<number, number>> = Array.from(
    { length: n },
    (): Map<number, number> => new Map<number, number>(),
  );
  // Pinocchio/attachment.cpp:80-86,112-120,138-158. Accumulate twice
  // each incident triangle area and the two cotangents opposite each edge.
  for (let i: number = 0; i < triangles.length; i += 3) {
    const a: number = triangles[i]!;
    const b: number = triangles[i + 1]!;
    const c: number = triangles[i + 2]!;
    const pa: IAutoMovieVector3 = points[a]!;
    const pb: IAutoMovieVector3 = points[b]!;
    const pc: IAutoMovieVector3 = points[c]!;
    const abx: number = (pb.x - pa.x) * unit;
    const aby: number = (pb.y - pa.y) * unit;
    const abz: number = (pb.z - pa.z) * unit;
    const acx: number = (pc.x - pa.x) * unit;
    const acy: number = (pc.y - pa.y) * unit;
    const acz: number = (pc.z - pa.z) * unit;
    const bcx: number = (pc.x - pb.x) * unit;
    const bcy: number = (pc.y - pb.y) * unit;
    const bcz: number = (pc.z - pb.z) * unit;
    const fx: number = aby * acz - abz * acy;
    const fy: number = abz * acx - abx * acz;
    const fz: number = abx * acy - aby * acx;
    const area: number = fastHypot3(fx, fy, fz);
    if (area <= 0) throw new RangeError("Collapsed cover triangle");
    const invArea: number = 1 / area;
    const nx: number = fx * invArea;
    const ny: number = fy * invArea;
    const nz: number = fz * invArea;
    const oa: number = 3 * a;
    const ob: number = 3 * b;
    const oc: number = 3 * c;
    normals[oa] = normals[oa]! + nx;
    normals[oa + 1] = normals[oa + 1]! + ny;
    normals[oa + 2] = normals[oa + 2]! + nz;
    normals[ob] = normals[ob]! + nx;
    normals[ob + 1] = normals[ob + 1]! + ny;
    normals[ob + 2] = normals[ob + 2]! + nz;
    normals[oc] = normals[oc]! + nx;
    normals[oc + 1] = normals[oc + 1]! + ny;
    normals[oc + 2] = normals[oc + 2]! + nz;
    areas[a] = areas[a]! + area;
    areas[b] = areas[b]! + area;
    areas[c] = areas[c]! + area;
    const invDenom: number = 1 / (area + 1e-6);
    edge(b, c, (abx * acx + aby * acy + abz * acz) * invDenom);
    edge(c, a, -(abx * bcx + aby * bcy + abz * bcz) * invDenom);
    edge(a, b, (acx * bcx + acy * bcy + acz * bcz) * invDenom);
  }
  const edges: IQuadraticEdge[] = [];
  for (let row: number = 0; row < n; ++row)
    for (const [column, value] of rows[row]!) edges.push({ row, column, value });

  // Pinocchio/attachment.cpp:35-42,88-103,123-136,165-176 and
  // Pinocchio/attachment.h:38-54,71. A convex hull's distance sublevel
  // set is convex. Testing the projected endpoint covers the whole ray.
  // The final 1.00001 tie window is inside the 1.0001 visibility window.
  const distance = prepareReadPhysicalHullFacesPoint(hull, false);
  const barCount: number = bars.length;
  const axes = bars.map(([a, b]) => prepareClosestSegment(a, b));
  const loads: Float64Array[] = Array.from(
    { length: barCount },
    (): Float64Array => new Float64Array(n),
  );
  const zeroSpan: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const near: ReturnType<typeof closestPreparedSegmentPoints>[] = new Array(barCount);
  const visible: number[] = [];
  let heated: boolean = false;
  for (let i: number = 0; i < n; ++i) {
    const point: IAutoMovieVector3 = points[i]!;
    const vertex = { start: point, span: zeroSpan };
    let closest: number = Infinity;
    for (let j: number = 0; j < barCount; ++j) {
      const item = closestPreparedSegmentPoints(axes[j]!, vertex);
      near[j] = item;
      if (item.distance < closest) closest = item.distance;
    }
    const oi: number = 3 * i;
    const rnx: number = normals[oi]!;
    const rny: number = normals[oi + 1]!;
    const rnz: number = normals[oi + 2]!;
    const nLen: number = fastHypot3(rnx, rny, rnz);
    const ox: number = nLen === 0 ? 0 : rnx / nLen;
    const oy: number = nLen === 0 ? 0 : rny / nLen;
    const oz: number = nLen === 0 ? 0 : rnz / nLen;
    visible.length = 0;
    const cutoff: number = closest * 1.00001;
    for (let j: number = 0; j < barCount; ++j) {
      const item = near[j]!;
      if (item.distance > cutoff) continue;
      const dx: number = point.x - item.pointA.x;
      const dy: number = point.y - item.pointA.y;
      const dz: number = point.z - item.pointA.z;
      const dLen: number = fastHypot3(dx, dy, dz);
      const align: number =
        dLen === 0 ? 0 : (dx * ox + dy * oy + dz * oz) / dLen;
      if (align > 0.5 && distance(item.pointA) * unit <= 0.002) visible.push(j);
    }
    if (!visible.length) continue;
    heated = true;
    const scaleDist: number = unit * closest + 1e-8;
    const heat: number =
      (visible.length * (areas[i]! + 1e-10)) / (scaleDist * scaleDist);
    diagonal[i] = diagonal[i]! + heat;
    for (let k: number = 0; k < visible.length; ++k) loads[visible[k]!]![i] = heat;
  }
  if (!heated) throw new RangeError("No nearest cover bone is visible from the surface");
  const weights = solveCoverHeat(diagonal, edges, loads);
  // Pinocchio/attachment.cpp:177-194. Discard tiny contributions before
  // normalizing each vertex, including ties between visible bones.
  for (let i: number = 0; i < n; ++i) {
    let total: number = 0;
    for (let j: number = 0; j < weights.length; ++j) {
      const column: Float64Array = weights[j]!;
      const value: number = column[i]!;
      const clipped: number = value > 1e-8 ? (value < 1 ? value : 1) : 0;
      column[i] = clipped;
      total += clipped;
    }
    if (total <= 0) throw new RangeError(`Cover vertex ${i} has no positive heat weight`);
    for (let j: number = 0; j < weights.length; ++j)
      weights[j]![i] = weights[j]![i]! / total;
  }
  return weights;

  function edge(a: number, b: number, cotangent: number): void {
    diagonal[a] = diagonal[a]! + cotangent;
    diagonal[b] = diagonal[b]! + cotangent;
    const row: Map<number, number> = rows[a < b ? a : b]!;
    const column: number = a < b ? b : a;
    const prev: number | undefined = row.get(column);
    row.set(column, prev === undefined ? -cotangent : prev - cotangent);
  }
}

function fastHypot3(x: number, y: number, z: number): number {
  const ax: number = x < 0 ? -x : x;
  const ay: number = y < 0 ? -y : y;
  const az: number = z < 0 ? -z : z;
  const max: number = ax > ay ? (ax > az ? ax : az) : ay > az ? ay : az;
  if (max === 0) return 0;
  if (max > 1e-150 && max < 1e150) return Math.sqrt(x * x + y * y + z * z);
  return Math.hypot(x, y, z);
}
