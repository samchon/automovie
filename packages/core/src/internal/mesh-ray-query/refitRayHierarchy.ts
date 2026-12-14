import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";

// Refit a median-split ray hierarchy to moved vertices of the same topology.
// The node tree, leaf ranges and traversal order stay those of the initial
// build. Leaf boxes are rescanned from the current triangle corners and each
// interior box is the union of its children, visited bottom-up. Nodes are
// numbered in preorder, so every child follows its parent and a reverse sweep
// reaches both children before the parent. The edge table is rewritten from
// the current corners with the same arithmetic as the initial build, so a
// triangle's intersection reads match a fresh build bit for bit.
// https://github.com/flexible-collision-library/fcl/blob/ae86ecde788086110f8a4cea54ae1949df8a21d3/include/fcl/geometry/bvh/BVH_model-inl.h#L942-L1027
export function refitRayHierarchy(
  tree: IRayHierarchy,
  positions: readonly number[],
  indices: readonly number[],
): IRayHierarchy {
  const { leftChild, rightChild, first, span, order } = tree;
  const count: number = order.length;
  const edge: Float64Array = new Float64Array(9 * count);
  for (let i: number = 0; i < count; ++i) {
    const t: number = order[i]!;
    const a: number = 3 * indices[3 * t]!;
    const b: number = 3 * indices[3 * t + 1]!;
    const c: number = 3 * indices[3 * t + 2]!;
    for (let axis: number = 0; axis < 3; ++axis) {
      const origin: number = positions[a + axis]!;
      edge[9 * i + axis] = origin;
      edge[9 * i + 3 + axis] = positions[b + axis]! - origin;
      edge[9 * i + 6 + axis] = positions[c + axis]! - origin;
    }
  }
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
  return { box, leftChild, rightChild, first, span, order, edge };
}
