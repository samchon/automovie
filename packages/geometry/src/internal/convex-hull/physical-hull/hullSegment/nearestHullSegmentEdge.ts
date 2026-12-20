import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHullSegmentSimplex } from "./IHullSegmentSimplex";
import type { IHullSegmentVertex } from "./IHullSegmentVertex";
import { isolateHullSegmentVertex } from "./isolateHullSegmentVertex";
import { keepHullSegmentVertex } from "./keepHullSegmentVertex";

/**
 * Find the point of a difference segment nearest the origin.
 *
 * @param p The segment's first vertex.
 * @param q The segment's second vertex.
 * @param out Receives the nearest point's vertices and weights.
 */
export function nearestHullSegmentEdge(
  p: IHullSegmentVertex,
  q: IHullSegmentVertex,
  out: IHullSegmentSimplex,
): void {
  const pw: IAutoMovieVector3 = p.w;
  const qw: IAutoMovieVector3 = q.w;
  const ex: number = qw.x - pw.x;
  const ey: number = qw.y - pw.y;
  const ez: number = qw.z - pw.z;
  const ee: number = ex * ex + ey * ey + ez * ez;
  const t: number = ee > 0 ? -(pw.x * ex + pw.y * ey + pw.z * ez) / ee : 0;
  if (t <= 0) return isolateHullSegmentVertex(out, p);
  if (t >= 1) return isolateHullSegmentVertex(out, q);
  out.size = 0;
  keepHullSegmentVertex(out, p, 1 - t);
  keepHullSegmentVertex(out, q, t);
}
