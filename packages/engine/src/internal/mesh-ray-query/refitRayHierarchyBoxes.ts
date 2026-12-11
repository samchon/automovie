import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";

/**
 * Refit a median-split hierarchy's node boxes to moved vertices of the same
 * topology.
 *
 * The node tree, leaf ranges and traversal order stay those of the initial
 * build. Leaf boxes are rescanned from the current triangle corners and each
 * interior box is the union of its children, visited bottom-up: nodes are
 * numbered in preorder, so every child follows its parent and a reverse sweep
 * reaches both children before the parent.
 * https://github.com/flexible-collision-library/fcl/blob/ae86ecde788086110f8a4cea54ae1949df8a21d3/include/fcl/geometry/bvh/BVH_model-inl.h#L942-L1027
 */
export function refitRayHierarchyBoxes(
  tree: Pick<IRayHierarchy, "box" | "leftChild" | "rightChild" | "first" | "span" | "order">,
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
): Float64Array {
  const { leftChild, rightChild, first, span, order } = tree;
  const box: Float64Array = new Float64Array(tree.box.length);
  for (let node: number = leftChild.length - 1; node >= 0; --node) {
    const at: number = 6 * node;
    if (leftChild[node]! >= 0) {
      const l: number = 6 * leftChild[node]!;
      const r: number = 6 * rightChild[node]!;
      for (let axis: number = 0; axis < 3; ++axis) {
        box[at + axis] = Math.min(box[l + axis]!, box[r + axis]!);
        box[at + 3 + axis] = Math.max(box[l + 3 + axis]!, box[r + 3 + axis]!);
      }
      continue;
    }
    for (let axis: number = 0; axis < 3; ++axis) {
      let low: number = Infinity;
      let high: number = -Infinity;
      const end: number = first[node]! + span[node]!;
      for (let i: number = first[node]!; i < end; ++i) {
        const t: number = order[i]!;
        for (let k: number = 0; k < 3; ++k) {
          const value: number = positions[3 * indices[3 * t + k]! + axis]!;
          if (value < low) low = value;
          if (value > high) high = value;
        }
      }
      box[at + axis] = low;
      box[at + 3 + axis] = high;
    }
  }
  return box;
}
