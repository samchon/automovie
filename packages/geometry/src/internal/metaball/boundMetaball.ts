import type {
  AutoMovieVector3Tuple,
  IAutoMovieMeshQueryHierarchy,
} from "@automovie/interface";

import type { IMetaballSupport } from "./IMetaballSupport";

/**
 * Enclose the density on a box or its low-to-high diagonal.
 *
 * Each positive kernel decreases radially. The nearest point clamps the
 * centre to the box and the farthest takes the farther end on each axis.
 * On a segment, squared distance is convex in the line parameter. Its
 * maximum is at one of the two endpoints. The enclosing box still gives
 * a conservative upper density bound for early rejection.
 */
export function boundMetaball(
  root: IAutoMovieMeshQueryHierarchy<IMetaballSupport>,
  low: AutoMovieVector3Tuple,
  high: AutoMovieVector3Tuple,
  segment: boolean,
): [number, number] {
  let lower: number = 0;
  let upper: number = 0;
  function visit(node: IAutoMovieMeshQueryHierarchy<IMetaballSupport>): void {
    for (let axis: number = 0; axis < 3; ++axis)
      if (high[axis]! < node.low[axis]! || low[axis]! > node.high[axis]!)
        return;
    if (node.type === "branch") {
      visit(node.left);
      visit(node.right);
      return;
    }
    for (const { centre, radius, strength } of node.triangles) {
      let near: number = 0;
      let far: number = 0;
      let other: number = 0;
      for (let axis: number = 0; axis < 3; ++axis) {
        const a: number = (low[axis]! - centre[axis]!) / radius;
        const b: number = (high[axis]! - centre[axis]!) / radius;
        const min: number = Math.max(0, a, -b);
        near += min * min;
        if (segment) {
          far += a * a;
          other += b * b;
        } else {
          const max: number = Math.max(Math.abs(a), Math.abs(b));
          far += max * max;
        }
      }
      const u: number = Math.max(0, 1 - near);
      const l: number = Math.max(0, 1 - Math.max(far, other));
      lower += strength * l * l * l;
      upper += strength * u * u * u;
    }
  }
  visit(root);
  return [lower, upper];
}
