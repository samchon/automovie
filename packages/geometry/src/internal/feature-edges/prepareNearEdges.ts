import type {
  IAutoMovieMeasureFeatureEdges,
  IAutoMovieVector3,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";
import { buildRayHierarchy } from "../spatial-search/buildRayHierarchy";

/**
 * Prepare to find the edges whose boxes come within `reach` of the box of a triangle.
 *
 * It leaves out no edge within `reach` and gives some that are farther, so that whoever
 * measures the distances need not measure those to all edges.
 *
 * @returns A reader of the numbers of such edges, in no particular order.
 */
export function prepareNearEdges(
  edges: readonly Pick<IAutoMovieMeasureFeatureEdges.IEdge, "a" | "b">[],
  reach: number,
): (triangle: readonly IAutoMovieVector3[]) => number[] {
  if (edges.length === 0) return (): number[] => [];
  // An edge is a triangle whose last two corners are one.
  const tree: IRayHierarchy = buildRayHierarchy(
    edges.flatMap(({ a, b }): number[] => [a.x, a.y, a.z, b.x, b.y, b.z]),
    edges.flatMap((_, i: number): number[] => [2 * i, 2 * i + 1, 2 * i + 1]),
  );
  const { box, leftChild, rightChild, first, span, order } = tree;
  // The rounding of the sums below must not lose an edge that lies just at the reach.
  const grown: number =
    reach +
    weldDistance(Math.max(reach, ...box.subarray(0, 6).map(Math.abs)));
  return (triangle: readonly IAutoMovieVector3[]): number[] => {
    const low: number[] = [Infinity, Infinity, Infinity];
    const high: number[] = [-Infinity, -Infinity, -Infinity];
    for (const { x, y, z } of triangle)
      [x, y, z].forEach((value: number, axis: number): void => {
        low[axis] = Math.min(low[axis]!, value - grown);
        high[axis] = Math.max(high[axis]!, value + grown);
      });
    const found: number[] = [];
    const open: number[] = [0];
    while (open.length !== 0) {
      const node: number = open.pop()!;
      if (apart(node)) continue;
      if (leftChild[node]! < 0)
        for (
          let at: number = first[node]!;
          at < first[node]! + span[node]!;
          ++at
        )
          found.push(order[at]!);
      else open.push(rightChild[node]!, leftChild[node]!);
    }
    return found;

    function apart(node: number): boolean {
      for (let axis: number = 0; axis < 3; ++axis)
        if (
          box[6 * node + axis]! > high[axis]! ||
          box[6 * node + 3 + axis]! < low[axis]!
        )
          return true;
      return false;
    }
  };
}
