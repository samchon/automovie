import type { IAutoMovieVector3 } from "@automovie/interface";

import { HULL_SEGMENT_TETRAHEDRON_FACES } from "./HULL_SEGMENT_TETRAHEDRON_FACES";
import type { IHullSegmentSimplex } from "./IHullSegmentSimplex";
import type { IHullSegmentVertex } from "./IHullSegmentVertex";
import type { IHullSegmentWorkspace } from "./IHullSegmentWorkspace";
import { combineHullSegmentSimplex } from "./combineHullSegmentSimplex";
import { copyHullSegmentSimplex } from "./copyHullSegmentSimplex";
import { isolateHullSegmentVertex } from "./isolateHullSegmentVertex";
import { nearestHullSegmentEdge } from "./nearestHullSegmentEdge";
import { nearestHullSegmentTriangle } from "./nearestHullSegmentTriangle";

/**
 * Reduce a simplex to the smallest face holding its point nearest the origin.
 *
 * @param simplex The simplex of one to four vertices.
 * @param out Receives that point's vertices and weights.
 * @param work The solve's workspace.
 * @returns False when the origin is inside a tetrahedron.
 */
export function reduceHullSegmentSimplex(
  simplex: IHullSegmentSimplex,
  out: IHullSegmentSimplex,
  work: IHullSegmentWorkspace,
): boolean {
  const vertices: readonly IHullSegmentVertex[] = simplex.vertices;
  if (simplex.size === 1) {
    isolateHullSegmentVertex(out, vertices[0]!);
    return true;
  }
  if (simplex.size === 2) {
    nearestHullSegmentEdge(vertices[0]!, vertices[1]!, out);
    return true;
  }
  if (simplex.size === 3) {
    nearestHullSegmentTriangle(
      vertices[0]!, vertices[1]!, vertices[2]!, out, work.triangleWeights,
    );
    return true;
  }
  let found: boolean = false;
  let least: number = Infinity;
  const face: IHullSegmentSimplex = work.face;
  // A face is a candidate when the origin lies beyond it from the fourth
  // vertex; a flat tetrahedron offers every face.
  for (let f: number = 0; f < HULL_SEGMENT_TETRAHEDRON_FACES.length; ++f) {
    const entry = HULL_SEGMENT_TETRAHEDRON_FACES[f]!;
    const p: IHullSegmentVertex = vertices[entry[0]]!;
    const q: IHullSegmentVertex = vertices[entry[1]]!;
    const r: IHullSegmentVertex = vertices[entry[2]]!;
    const opposite: IHullSegmentVertex = vertices[entry[3]]!;
    const pw: IAutoMovieVector3 = p.w;
    const qw: IAutoMovieVector3 = q.w;
    const rw: IAutoMovieVector3 = r.w;
    const ow: IAutoMovieVector3 = opposite.w;
    const qpx: number = qw.x - pw.x;
    const qpy: number = qw.y - pw.y;
    const qpz: number = qw.z - pw.z;
    const rpx: number = rw.x - pw.x;
    const rpy: number = rw.y - pw.y;
    const rpz: number = rw.z - pw.z;
    const nx: number = qpy * rpz - qpz * rpy;
    const ny: number = qpz * rpx - qpx * rpz;
    const nz: number = qpx * rpy - qpy * rpx;
    const side: number =
      (ow.x - pw.x) * nx + (ow.y - pw.y) * ny + (ow.z - pw.z) * nz;
    if (-(pw.x * nx + pw.y * ny + pw.z * nz) * side >= 0 && side !== 0)
      continue;
    nearestHullSegmentTriangle(p, q, r, face, work.triangleWeights);
    const u: IAutoMovieVector3 = combineHullSegmentSimplex(face, work.measure);
    const distance: number = u.x * u.x + u.y * u.y + u.z * u.z;
    if (distance < least) {
      least = distance;
      found = true;
      copyHullSegmentSimplex(face, out);
    }
  }
  return found;
}
