import type { IAutoMovieVector3 } from "@automovie/interface";

import { dot } from "../../../vectors/vector3/dot";
import { subtract } from "../../../vectors/vector3/subtract";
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
  const e: IAutoMovieVector3 = subtract(q.w, p.w);
  const ee: number = dot(e, e);
  const t: number = ee > 0 ? -dot(p.w, e) / ee : 0;
  if (t <= 0) return isolateHullSegmentVertex(out, p);
  if (t >= 1) return isolateHullSegmentVertex(out, q);
  out.size = 0;
  keepHullSegmentVertex(out, p, 1 - t);
  keepHullSegmentVertex(out, q, t);
}
