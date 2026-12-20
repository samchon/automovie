import type { IHullSegmentSimplex } from "./IHullSegmentSimplex";
import type { IHullSegmentVertex } from "./IHullSegmentVertex";
import { keepHullSegmentVertex } from "./keepHullSegmentVertex";

/**
 * Reset a simplex to one vertex of unit weight.
 *
 * @param out The simplex reset.
 * @param point The vertex.
 */
export function isolateHullSegmentVertex(
  out: IHullSegmentSimplex,
  point: IHullSegmentVertex,
): void {
  out.size = 0;
  keepHullSegmentVertex(out, point, 1);
}
