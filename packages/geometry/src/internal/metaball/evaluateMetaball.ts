import type {
  AutoMovieVector3Tuple,
  IAutoMovieMeshQueryHierarchy,
} from "@automovie/interface";

import type { IMetaballSupport } from "./IMetaballSupport";

/**
 * Differentiate the compact cubic in normalized coordinates.
 *
 * With u = (x - centre)/R, differentiating w(1 - u.u)^3 gives -6w q² u/R.
 * Left-first traversal fixes the order of all nonzero additions.
 *
 * @reference [Blender](https://github.com/blender/blender): the density of a metaball, the method alone
 */
export function evaluateMetaball(
  root: IAutoMovieMeshQueryHierarchy<IMetaballSupport>,
  point: Readonly<AutoMovieVector3Tuple>,
  gradient?: AutoMovieVector3Tuple,
): number {
  let density: number = 0;
  let gx: number = 0;
  let gy: number = 0;
  let gz: number = 0;
  function visit(node: IAutoMovieMeshQueryHierarchy<IMetaballSupport>): void {
    for (let axis: number = 0; axis < 3; ++axis)
      if (point[axis]! < node.low[axis]! || point[axis]! > node.high[axis]!)
        return;
    if (node.type === "branch") {
      visit(node.left);
      visit(node.right);
      return;
    }
    for (const support of node.triangles) {
      const { centre, radius, strength }: IMetaballSupport = support;
      const x: number = (point[0] - centre[0]!) / radius;
      const y: number = (point[1] - centre[1]!) / radius;
      const z: number = (point[2] - centre[2]!) / radius;
      const q: number = 1 - (x * x + y * y + z * z);
      if (q <= 0) continue;
      density += strength * q * q * q;
      if (!gradient) continue;
      const scale: number = support.derivative * q * q;
      gx += scale * x;
      gy += scale * y;
      gz += scale * z;
    }
  }
  visit(root);
  if (gradient) {
    gradient[0] = gx;
    gradient[1] = gy;
    gradient[2] = gz;
  }
  return density;
}
