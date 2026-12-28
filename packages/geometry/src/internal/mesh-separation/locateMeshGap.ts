import type { IMeshGapBest } from "./IMeshGapBest";
import type { IMeshGapSurface } from "./IMeshGapSurface";
import type { IMeshGapWitness } from "./IMeshGapWitness";
import { materializeMeshGapWitness } from "./materializeMeshGapWitness";
import { visitMeshGap } from "./visitMeshGap";

/**
 * Find the nearest places of two prepared triangle surfaces in one metre frame.
 *
 * The distance is that of `measureMeshGap`, and so is what it says of surfaces
 * that cross. Several pairs of places may lie equally near; the walk's first is
 * returned.
 *
 * @param margins Nonnegative offsets in metres per input triangle, in each
 *   surface's original order. Absent offsets are zero. The pair minimizes
 *   distance minus both offsets. Ties then follow the original face order.
 * @returns The gap, and the place on each middle surface as x, y and z.
 */
export function locateMeshGap(
  first: IMeshGapSurface,
  second: IMeshGapSurface,
  margins?: { readonly first?: ArrayLike<number>; readonly second?: ArrayLike<number> },
): { distance: number; first: number[]; second: number[] } {
  const witness: IMeshGapWitness = {
    kind: 0,
    i: 0,
    j: 0,
    k: 0,
    l: 0,
    s0: 0,
    s1: 0,
    s2: 0,
  };
  const best: IMeshGapBest = margins === undefined
    ? { distance2: Infinity, witness }
    : {
        distance2: Infinity,
        witness,
        margins: {
          ...margins,
          maximum: maximum(margins.first) + maximum(margins.second),
          gap: Infinity,
        },
      };
  const scratch: Float64Array = new Float64Array(3);
  visitMeshGap(first.root, second.root, best, scratch);
  const places: { first: number[]; second: number[] } =
    materializeMeshGapWitness(witness);
  return {
    distance: best.margins?.gap ?? best.distance ?? Math.sqrt(best.distance2),
    ...places,
  };

  function maximum(values?: ArrayLike<number>): number {
    let largest: number = 0;
    if (values)
      for (let i: number = 0; i < values.length; ++i)
        largest = Math.max(largest, values[i]!);
    return largest;
  }
}
