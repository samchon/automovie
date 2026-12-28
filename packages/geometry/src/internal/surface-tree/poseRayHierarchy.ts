import { refitRayHierarchyBoxes } from "../mesh-ray-query/refitRayHierarchyBoxes";
import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";

/**
 * Move the triangles of a tree to new places of their vertices, in the arrays of the tree.
 *
 * What was prepared on the tree reads the new places from then on. The division of the tree
 * stays as it was built, so a surface that bends a little keeps a good tree and one that is
 * torn far apart is better built anew. Either way every answer is right.
 *
 * @param positions Flat XYZ triples of all vertices, in the order of the build.
 * @param indices The triangles of the build.
 */
export function poseRayHierarchy(
  tree: IRayHierarchy,
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
): void {
  const { order, corner }: IRayHierarchy = tree;
  for (let k: number = 0; k < order.length; ++k) {
    const triangle: number = 3 * order[k]!;
    for (let i: number = 0; i < 3; ++i) {
      const from: number = 3 * indices[triangle + i]!;
      const to: number = 9 * k + 3 * i;
      corner[to] = positions[from]!;
      corner[to + 1] = positions[from + 1]!;
      corner[to + 2] = positions[from + 2]!;
    }
  }
  refitRayHierarchyBoxes(tree, positions, indices, undefined, tree.box);
}
