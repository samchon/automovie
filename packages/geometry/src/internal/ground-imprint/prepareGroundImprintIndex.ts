import type { IGroundImprintBounds } from "./IGroundImprintBounds";
import type { IGroundImprintStamp } from "./IGroundImprintStamp";
import type { IGroundImprintStampTree } from "./IGroundImprintStampTree";

/**
 * Build the median-split AABB hierarchy from FCL's HierarchyTree::topdown_0
 * (ae86ecde788086110f8a4cea54ae1949df8a21d3, BSD-3-Clause,
 * include/fcl/broadphase/detail/hierarchy_tree-inl.h). Split the longest XZ
 * extent at the median center and retain the earliest press in each subtree.
 */
export function prepareGroundImprintIndex(
  stamps: readonly IGroundImprintStamp[],
): IGroundImprintStampTree {
  const centersX: number[] = stamps.map(
    ({ bounds }: IGroundImprintStamp): number =>
      bounds.left / 2 + bounds.right / 2,
  );
  const centersZ: number[] = stamps.map(
    ({ bounds }: IGroundImprintStamp): number =>
      bounds.near / 2 + bounds.far / 2,
  );
  return build(
    stamps.map((_stamp: IGroundImprintStamp, index: number): number => index),
  );

  function build(indices: number[]): IGroundImprintStampTree {
    const initial: number = indices[0]!;
    if (indices.length === 1)
      return { bounds: stamps[initial]!.bounds, first: initial };

    const bounds: IGroundImprintBounds = {
      ...stamps[initial]!.bounds,
    };
    for (let i: number = 1; i < indices.length; ++i) {
      const other: IGroundImprintBounds = stamps[indices[i]!]!.bounds;
      bounds.left = Math.min(bounds.left, other.left);
      bounds.right = Math.max(bounds.right, other.right);
      bounds.near = Math.min(bounds.near, other.near);
      bounds.far = Math.max(bounds.far, other.far);
    }
    const centers: readonly number[] =
      bounds.far - bounds.near > bounds.right - bounds.left
        ? centersZ
        : centersX;
    indices.sort(
      (a: number, b: number): number => centers[a]! - centers[b]! || a - b,
    );
    const middle: number = Math.floor(indices.length / 2);
    const left: IGroundImprintStampTree = build(indices.slice(0, middle));
    const right: IGroundImprintStampTree = build(indices.slice(middle));
    return left.first < right.first
      ? { bounds, first: left.first, children: [left, right] }
      : { bounds, first: right.first, children: [right, left] };
  }
}
