import { AutoMovieGeometrySpatialSearchOperations } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPreparedSeparationNode } from "./IPreparedSeparationNode";
import type { IResidentTriangle } from "./IResidentTriangle";

const partitionMeshOrdinals = AutoMovieGeometrySpatialSearchOperations.partitionMeshOrdinals;

/** Partition by box extent while preserving the public builder's stable leaf order. */
export function buildSeparationHierarchy(
  triangles: readonly IResidentTriangle[],
): IPreparedSeparationNode {
  const order: Int32Array = Int32Array.from(triangles, ({ id }) => id);
  function build(
    from: number,
    to: number,
    priorAxes: readonly number[],
    priorCompare?: (a: number, b: number) => number,
  ): IPreparedSeparationNode {
    const low: number[] = [Infinity, Infinity, Infinity];
    const high: number[] = [-Infinity, -Infinity, -Infinity];
    for (let i: number = from; i < to; ++i) {
      const triangle: IResidentTriangle = triangles[order[i]!]!;
      for (let axis: number = 0; axis < 3; ++axis) {
        low[axis] = Math.min(low[axis]!, triangle.low[axis]!);
        high[axis] = Math.max(high[axis]!, triangle.high[axis]!);
      }
    }
    const corners: [IAutoMovieVector3, IAutoMovieVector3] = [
      { x: low[0]!, y: low[1]!, z: low[2]! },
      { x: high[0]!, y: high[1]!, z: high[2]! },
    ];
    if (to - from <= 12) {
      if (priorCompare === undefined)
        return { type: "leaf", corners, triangles };
      // Partition establishes membership. Restore the parent's stable order
      // for the first failed witness and the exact shared work budget.
      const leaf: Int32Array = order.subarray(from, to).sort(priorCompare);
      return {
        type: "leaf",
        corners,
        triangles: Array.from(
          leaf,
          (id: number): IResidentTriangle => triangles[id]!,
        ),
      };
    }
    let axis: number = 0;
    for (let candidate: number = 1; candidate < 3; ++candidate)
      if (high[candidate]! - low[candidate]! > high[axis]! - low[axis]!)
        axis = candidate;
    const axes: readonly number[] = [
      axis,
      ...priorAxes.filter((prior: number): boolean => prior !== axis),
    ];
    const compare = (a: number, b: number): number => {
      const first: number[] = triangles[a]!.centre;
      const second: number[] = triangles[b]!.centre;
      for (const dimension of axes) {
        if (first[dimension]! < second[dimension]!) return -1;
        if (first[dimension]! > second[dimension]!) return 1;
      }
      return a - b;
    };
    const middle: number = from + Math.floor((to - from) / 2);
    partitionMeshOrdinals(order, middle, from, to - 1, compare);
    return {
      type: "branch",
      corners,
      left: build(from, middle, axes, compare),
      right: build(middle, to, axes, compare),
    };
  }
  return build(0, order.length, []);
}
