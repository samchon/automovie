import type { IAutoMovieVector3 } from "@automovie/interface";

import { closestPointOnTriangle } from "../../../triangle-geometry/closestPointOnTriangle";
import type { IHullSegmentSimplex } from "./IHullSegmentSimplex";
import type { IHullSegmentVertex } from "./IHullSegmentVertex";
import { keepHullSegmentVertex } from "./keepHullSegmentVertex";

/** The triangle's own weights, read before the next call overwrites them. */
const WEIGHTS: Float64Array = new Float64Array(3);

/**
 * Find the difference triangle's point nearest the origin.
 *
 * @param p The first vertex.
 * @param q The second vertex.
 * @param r The third vertex.
 * @param out Receives the nearest point's vertices and weights.
 */
export function nearestHullSegmentTriangle(
  p: IHullSegmentVertex,
  q: IHullSegmentVertex,
  r: IHullSegmentVertex,
  out: IHullSegmentSimplex,
): void {
  const pw: IAutoMovieVector3 = p.w;
  const qw: IAutoMovieVector3 = q.w;
  const rw: IAutoMovieVector3 = r.w;
  closestPointOnTriangle(
    0,
    0,
    0,
    pw.x,
    pw.y,
    pw.z,
    qw.x,
    qw.y,
    qw.z,
    rw.x,
    rw.y,
    rw.z,
    WEIGHTS,
  );
  out.size = 0;
  keepHullSegmentVertex(out, p, WEIGHTS[0]!);
  keepHullSegmentVertex(out, q, WEIGHTS[1]!);
  keepHullSegmentVertex(out, r, WEIGHTS[2]!);
}
