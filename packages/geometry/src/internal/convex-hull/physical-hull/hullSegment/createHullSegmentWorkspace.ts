import type { IHullSegmentVertex } from "./IHullSegmentVertex";
import type { IHullSegmentWorkspace } from "./IHullSegmentWorkspace";
import { createHullSegmentSimplex } from "./createHullSegmentSimplex";

/**
 * Create the support records, simplices and vectors of one solve.
 *
 * @returns Four support records in slots 0 to 3, three empty simplices and
 * three zero vectors.
 */
export function createHullSegmentWorkspace(): IHullSegmentWorkspace {
  return {
    supports: [0, 1, 2, 3].map(
      (slot: number): IHullSegmentVertex => ({
        w: { x: 0, y: 0, z: 0 },
        slot,
        vertex: 0,
        end: 0,
      }),
    ),
    first: createHullSegmentSimplex(),
    second: createHullSegmentSimplex(),
    face: createHullSegmentSimplex(),
    triangleWeights: new Float64Array(3),
    direction: { x: 0, y: 0, z: 0 },
    ray: { x: 0, y: 0, z: 0 },
    measure: { x: 0, y: 0, z: 0 },
  };
}
