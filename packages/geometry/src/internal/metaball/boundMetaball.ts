import type {
  AutoMovieVector3Tuple,
  IAutoMovieMeshQueryHierarchy,
} from "@automovie/interface";

import type { IMetaballSupport } from "./IMetaballSupport";
import { addMetaballBounds } from "./addMetaballBounds";

/**
 * Enclose the density on a box or its low-to-high diagonal by {@link addMetaballBounds}.
 *
 * @param reached Takes each element that reaches the box, in the order of the hierarchy.
 */
export function boundMetaball(
  root: IAutoMovieMeshQueryHierarchy<IMetaballSupport>,
  low: AutoMovieVector3Tuple,
  high: AutoMovieVector3Tuple,
  segment: boolean,
  reached?: IMetaballSupport[],
): [number, number] {
  const interval: [number, number] = [0, 0];
  function visit(node: IAutoMovieMeshQueryHierarchy<IMetaballSupport>): void {
    for (let axis: number = 0; axis < 3; ++axis)
      if (high[axis]! < node.low[axis]! || low[axis]! > node.high[axis]!)
        return;
    if (node.type === "branch") {
      visit(node.left);
      visit(node.right);
      return;
    }
    addMetaballBounds(node.triangles, low, high, segment, interval, reached);
  }
  visit(root);
  return interval;
}
