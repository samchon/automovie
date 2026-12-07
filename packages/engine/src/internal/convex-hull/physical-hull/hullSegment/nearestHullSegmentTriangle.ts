import type { IAutoMovieVector3 } from "@automovie/interface";

import { combineHullSegmentSimplex } from "./combineHullSegmentSimplex";
import { copyHullSegmentSimplex } from "./copyHullSegmentSimplex";
import type { IHullSegmentSimplex } from "./IHullSegmentSimplex";
import type { IHullSegmentVertex } from "./IHullSegmentVertex";
import type { IHullSegmentWorkspace } from "./IHullSegmentWorkspace";
import { isolateHullSegmentVertex } from "./isolateHullSegmentVertex";
import { keepHullSegmentVertex } from "./keepHullSegmentVertex";
import { nearestHullSegmentEdge } from "./nearestHullSegmentEdge";

/**
 * Find the difference triangle's point nearest the origin (Ericson 5.1.5).
 *
 * @param p The first vertex.
 * @param q The second vertex.
 * @param r The third vertex.
 * @param out Receives the nearest point's vertices and weights.
 * @param work The solve's workspace.
 */
export function nearestHullSegmentTriangle(
  p: IHullSegmentVertex,
  q: IHullSegmentVertex,
  r: IHullSegmentVertex,
  out: IHullSegmentSimplex,
  work: IHullSegmentWorkspace,
): void {
  const pw: IAutoMovieVector3 = p.w;
  const qw: IAutoMovieVector3 = q.w;
  const rw: IAutoMovieVector3 = r.w;
  const abx: number = qw.x - pw.x;
  const aby: number = qw.y - pw.y;
  const abz: number = qw.z - pw.z;
  const acx: number = rw.x - pw.x;
  const acy: number = rw.y - pw.y;
  const acz: number = rw.z - pw.z;
  const d1: number = -(abx * pw.x + aby * pw.y + abz * pw.z);
  const d2: number = -(acx * pw.x + acy * pw.y + acz * pw.z);
  if (d1 <= 0 && d2 <= 0) return isolateHullSegmentVertex(out, p);
  const d3: number = -(abx * qw.x + aby * qw.y + abz * qw.z);
  const d4: number = -(acx * qw.x + acy * qw.y + acz * qw.z);
  if (d3 >= 0 && d4 <= d3) return isolateHullSegmentVertex(out, q);
  out.size = 0;
  const vc: number = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const t: number = d1 / (d1 - d3);
    keepHullSegmentVertex(out, p, 1 - t);
    keepHullSegmentVertex(out, q, t);
    return;
  }
  const d5: number = -(abx * rw.x + aby * rw.y + abz * rw.z);
  const d6: number = -(acx * rw.x + acy * rw.y + acz * rw.z);
  if (d6 >= 0 && d5 <= d6) return isolateHullSegmentVertex(out, r);
  const vb: number = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) {
    const t: number = d2 / (d2 - d6);
    keepHullSegmentVertex(out, p, 1 - t);
    keepHullSegmentVertex(out, r, t);
    return;
  }
  const va: number = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const t: number = (d4 - d3) / (d4 - d3 + (d5 - d6));
    keepHullSegmentVertex(out, q, 1 - t);
    keepHullSegmentVertex(out, r, t);
    return;
  }
  const total: number = va + vb + vc;
  // A triangle of no area: the nearest of its edges.
  if (total <= 0) {
    nearestHullSegmentEdge(p, q, out);
    const first: IAutoMovieVector3 = combineHullSegmentSimplex(
      out,
      work.measure,
    );
    let least: number =
      first.x * first.x + first.y * first.y + first.z * first.z;
    const candidate: IHullSegmentSimplex = work.edge;
    nearestHullSegmentEdge(q, r, candidate);
    let u: IAutoMovieVector3 = combineHullSegmentSimplex(
      candidate,
      work.measure,
    );
    let distance: number = u.x * u.x + u.y * u.y + u.z * u.z;
    if (distance < least) {
      least = distance;
      copyHullSegmentSimplex(candidate, out);
    }
    nearestHullSegmentEdge(p, r, candidate);
    u = combineHullSegmentSimplex(candidate, work.measure);
    distance = u.x * u.x + u.y * u.y + u.z * u.z;
    if (distance < least) copyHullSegmentSimplex(candidate, out);
    return;
  }
  keepHullSegmentVertex(out, p, va / total);
  keepHullSegmentVertex(out, q, vb / total);
  keepHullSegmentVertex(out, r, vc / total);
}
