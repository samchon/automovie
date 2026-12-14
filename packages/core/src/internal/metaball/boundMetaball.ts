import type {
  AutoMovieVector3Tuple,
  IAutoMovieMeshQueryHierarchy,
} from "@automovie/interface";

import type { IMetaballSupport } from "./IMetaballSupport";

/**
 * Enclose the density on a box by interval addition.
 *
 * Each positive kernel decreases radially. The nearest point clamps the
 * centre to the box and the farthest takes the farther end on each axis.
 * Contributions may attain their extrema at different points.
 */
export function boundMetaball(
  root: IAutoMovieMeshQueryHierarchy<IMetaballSupport>,
  low: AutoMovieVector3Tuple,
  high: AutoMovieVector3Tuple,
): [number, number] {
  let lower: number = 0;
  let upper: number = 0;
  function visit(node: IAutoMovieMeshQueryHierarchy<IMetaballSupport>): void {
    for (let axis: number = 0; axis < 3; ++axis)
      if (high[axis]! < node.low[axis]! || low[axis]! > node.high[axis]!) return;
    if (node.type === "branch") {
      visit(node.left);
      visit(node.right);
      return;
    }
    for (const { centre, radius, strength } of node.triangles) {
      let near: number = 0;
      let far: number = 0;
      for (let axis: number = 0; axis < 3; ++axis) {
        const a: number = (low[axis]! - centre[axis]!) / radius;
        const b: number = (high[axis]! - centre[axis]!) / radius;
        const min: number = Math.max(0, a, -b);
        const max: number = Math.max(Math.abs(a), Math.abs(b));
        near += min * min;
        far += max * max;
      }
      const u: number = Math.max(0, 1 - near);
      const l: number = Math.max(0, 1 - far);
      lower += strength * l * l * l;
      upper += strength * u * u * u;
    }
  }
  visit(root);
  return [lower, upper];
}
