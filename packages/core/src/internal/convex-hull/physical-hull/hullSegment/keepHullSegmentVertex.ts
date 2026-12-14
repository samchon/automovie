import type { IHullSegmentSimplex } from "./IHullSegmentSimplex";
import type { IHullSegmentVertex } from "./IHullSegmentVertex";

/**
 * Append a vertex to a simplex when its weight is positive.
 *
 * @param out The simplex appended to.
 * @param point The vertex.
 * @param weight Its barycentric weight; a nonpositive weight drops it.
 */
export function keepHullSegmentVertex(
  out: IHullSegmentSimplex,
  point: IHullSegmentVertex,
  weight: number,
): void {
  if (weight > 0) {
    const i: number = out.size++;
    out.vertices[i] = point;
    out.weights[i] = weight;
  }
}
