import type {
  AutoMovieVector3Tuple,
  IAutoMovieMeshQueryHierarchy,
} from "@automovie/interface";

import type { IMetaballSupport } from "./IMetaballSupport";

/**
 * The part of a hierarchy that a box meets, in the same order, or null when it meets none.
 *
 * Any query within the box finds the same elements in it, and passes no node that the box misses.
 */
export function narrowMetaball(
  node: IAutoMovieMeshQueryHierarchy<IMetaballSupport>,
  low: AutoMovieVector3Tuple,
  high: AutoMovieVector3Tuple,
): IAutoMovieMeshQueryHierarchy<IMetaballSupport> | null {
  for (let axis: number = 0; axis < 3; ++axis)
    if (high[axis]! < node.low[axis]! || low[axis]! > node.high[axis]!) return null;
  if (node.type === "leaf") return node;
  const left: IAutoMovieMeshQueryHierarchy<IMetaballSupport> | null = narrowMetaball(node.left, low, high);
  const right: IAutoMovieMeshQueryHierarchy<IMetaballSupport> | null = narrowMetaball(node.right, low, high);
  if (left === null || right === null) return left ?? right;
  if (left === node.left && right === node.right) return node;
  return { type: "branch", low: node.low, high: node.high, left, right };
}
