import type { IHullSegmentSimplex } from "./IHullSegmentSimplex";
import type { IHullSegmentVertex } from "./IHullSegmentVertex";

/**
 * Create an empty simplex with room for a tetrahedron.
 *
 * @returns A simplex of size 0 with four vertex and weight slots.
 */
export function createHullSegmentSimplex(): IHullSegmentSimplex {
  return {
    size: 0,
    vertices: new Array<IHullSegmentVertex>(4),
    weights: [0, 0, 0, 0],
  };
}
