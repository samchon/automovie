import type { IAutoMovieSignedMeshQueryHit } from "@automovie/interface";

import { segmentShare } from "../segment-geometry/segmentShare";
import type { IBest } from "./IBest";
import type { ISignedMeshNormal } from "./ISignedMeshNormal";
import type { ITriangle } from "./ITriangle";

/*
 * Projection onto the face interior, otherwise onto its three closed segments,
 * written into the running best when it wins.
 *
 * This is the query's whole inner loop, so it allocates nothing: coordinates
 * stay in locals and only a winning feature is recorded. A hit is taken when it
 * is strictly nearer, or equally near on a lower triangle, which keeps one
 * feature deterministic across traversal orders; within one triangle the first
 * of two equally near segments wins.
 */
export function consider(
  point: readonly number[],
  t: ITriangle,
  normals: ISignedMeshNormal[],
  rim: ReadonlySet<number>,
  best: IBest,
): void {
  const px: number = point[0]!;
  const py: number = point[1]!;
  const pz: number = point[2]!;
  const nx: number = t.normal.raw[0]!;
  const ny: number = t.normal.raw[1]!;
  const nz: number = t.normal.raw[2]!;
  const ax: number = t.a[0]!;
  const ay: number = t.a[1]!;
  const az: number = t.a[2]!;
  const offset: number = (px - ax) * nx + (py - ay) * ny + (pz - az) * nz;
  const planeDist2: number = offset * offset;
  if (planeDist2 > best.distance2 * (1 + 1e-12)) return;
  const qx: number = px - offset * nx;
  const qy: number = py - offset * ny;
  const qz: number = pz - offset * nz;
  const vx: number = qx - ax;
  const vy: number = qy - ay;
  const vz: number = qz - az;
  const dab: number = vx * t.ab[0]! + vy * t.ab[1]! + vz * t.ab[2]!;
  const dac: number = vx * t.ac[0]! + vy * t.ac[1]! + vz * t.ac[2]!;
  const u: number = (dab * t.bb - dac * t.abac) / t.determinant;
  const w: number = (dac * t.aa - dab * t.abac) / t.determinant;
  if (u > 0 && w > 0 && u + w < 1) {
    if (
      planeDist2 < best.distance2 ||
      (planeDist2 === best.distance2 && t.id < best.triangle)
    ) {
      best.distance2 = planeDist2;
      best.hit = t;
      best.triangle = t.id;
      best.feature = "face";
      best.boundary = false;
      best.point[0] = qx;
      best.point[1] = qy;
      best.point[2] = qz;
      best.normal = t.normal;
    }
    return;
  }
  let nearest: number = Infinity;
  let cx: number = 0;
  let cy: number = 0;
  let cz: number = 0;
  let normal: ISignedMeshNormal = t.normal;
  let feature: IAutoMovieSignedMeshQueryHit["feature"] = "edge";
  let boundary: boolean = false;
  const segments = t.segments;
  for (let s: number = 0; s < segments.length; ++s) {
    const segment = segments[s]!;
    const sx: number = segment.point[0]!;
    const sy: number = segment.point[1]!;
    const sz: number = segment.point[2]!;
    const ex: number = segment.direction[0]!;
    const ey: number = segment.direction[1]!;
    const ez: number = segment.direction[2]!;
    const ratio: number = segmentShare(
      (px - sx) * ex + (py - sy) * ey + (pz - sz) * ez,
      segment.length2,
    );
    const rx: number = sx + ratio * ex;
    const ry: number = sy + ratio * ey;
    const rz: number = sz + ratio * ez;
    const dx: number = px - rx;
    const dy: number = py - ry;
    const dz: number = pz - rz;
    const distance2: number = dx * dx + dy * dy + dz * dz;
    if (distance2 >= nearest) continue;
    const vertex: number | undefined =
      ratio === 0 ? segment.from : ratio === 1 ? segment.to : undefined;
    nearest = distance2;
    cx = rx;
    cy = ry;
    cz = rz;
    normal = vertex === undefined ? segment.edge.normal : normals[vertex]!;
    feature = vertex === undefined ? "edge" : "vertex";
    boundary =
      vertex === undefined ? segment.edge.count === 1 : rim.has(vertex);
  }
  if (
    nearest < best.distance2 ||
    (nearest === best.distance2 && t.id < best.triangle)
  ) {
    best.distance2 = nearest;
    best.hit = t;
    best.triangle = t.id;
    best.feature = feature;
    best.boundary = boundary;
    best.point[0] = cx;
    best.point[1] = cy;
    best.point[2] = cz;
    best.normal = normal;
  }
}
