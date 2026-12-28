import type {
  AutoMovieVector3Tuple,
  IAutoMovieMeshQueryHierarchy,
} from "@automovie/interface";

import type { IMetaballSupport } from "./IMetaballSupport";
import { addMetaballBounds } from "./addMetaballBounds";

/**
 * The part of a hierarchy that a box meets, in the same order, or null when it meets none.
 *
 * Any query within the box finds the same elements in it, and passes no node that the box misses.
 *
 * @param interval Grows by the least and the greatest density on the box in the same walk.
 */
export function narrowMetaball(
  node: IAutoMovieMeshQueryHierarchy<IMetaballSupport>,
  low: AutoMovieVector3Tuple,
  high: AutoMovieVector3Tuple,
  interval: [number, number],
): IAutoMovieMeshQueryHierarchy<IMetaballSupport> | null {
  for (let axis: number = 0; axis < 3; ++axis)
    if (high[axis]! < node.low[axis]! || low[axis]! > node.high[axis]!) return null;
  if (node.type === "leaf") {
    addMetaballBounds(node.triangles, low, high, false, interval);
    return node;
  }
  const left: IAutoMovieMeshQueryHierarchy<IMetaballSupport> | null = narrowMetaball(node.left, low, high, interval);
  const right: IAutoMovieMeshQueryHierarchy<IMetaballSupport> | null = narrowMetaball(node.right, low, high, interval);
  if (left === null || right === null) return left ?? right;
  if (left === node.left && right === node.right) return node;
  return { type: "branch", low: node.low, high: node.high, left, right };
}
