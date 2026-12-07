import type { IHullSegmentSimplex } from "./IHullSegmentSimplex";
import { keepHullSegmentVertex } from "./keepHullSegmentVertex";

/**
 * Copy a simplex's vertices and positive weights.
 *
 * @param from The source simplex.
 * @param to The destination simplex.
 */
export function copyHullSegmentSimplex(
  from: IHullSegmentSimplex,
  to: IHullSegmentSimplex,
): void {
  to.size = 0;
  for (let i: number = 0; i < from.size; ++i)
    keepHullSegmentVertex(to, from.vertices[i]!, from.weights[i]!);
}
