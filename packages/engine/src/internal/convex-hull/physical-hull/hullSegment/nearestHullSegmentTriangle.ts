import type { IAutoMovieVector3 } from "@automovie/interface";

import { dot } from "../../../vectors/vector3/dot";
import { subtract } from "../../../vectors/vector3/subtract";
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
  const ab: IAutoMovieVector3 = subtract(q.w, p.w);
  const ac: IAutoMovieVector3 = subtract(r.w, p.w);
  const d1: number = -dot(ab, p.w);
  const d2: number = -dot(ac, p.w);
  if (d1 <= 0 && d2 <= 0) return isolateHullSegmentVertex(out, p);
  const d3: number = -dot(ab, q.w);
  const d4: number = -dot(ac, q.w);
  if (d3 >= 0 && d4 <= d3) return isolateHullSegmentVertex(out, q);
  out.size = 0;
  const vc: number = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) {
    const t: number = d1 / (d1 - d3);
    keepHullSegmentVertex(out, p, 1 - t);
    keepHullSegmentVertex(out, q, t);
    return;
  }
  const d5: number = -dot(ab, r.w);
  const d6: number = -dot(ac, r.w);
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
    let least: number = dot(first, first);
    const candidate: IHullSegmentSimplex = work.edge;
    for (const start of [q, p]) {
      nearestHullSegmentEdge(start, r, candidate);
      const u: IAutoMovieVector3 = combineHullSegmentSimplex(
        candidate,
        work.measure,
      );
      const distance: number = dot(u, u);
      if (distance < least) {
        least = distance;
        copyHullSegmentSimplex(candidate, out);
      }
    }
    return;
  }
  keepHullSegmentVertex(out, p, va / total);
  keepHullSegmentVertex(out, q, vb / total);
  keepHullSegmentVertex(out, r, vc / total);
}
