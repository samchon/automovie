/**
 * A compact preorder BVH over non-empty 2 mm surface cells of the HM08 samples
 * that admit one binding class, with each leaf's samples packed contiguously
 * in `places` and `samples` for cache-local 33-nearest-neighbour traversal.
 */
export interface IHumanFaceUnitsGrid {
  /** Left child node index per BVH node, or -1 for a leaf. */
  nodeLeft: Int32Array;

  /** Right child node index per BVH node, or -1 for a leaf. */
  nodeRight: Int32Array;

  /** First packed sample index in `samples`/`places` for a leaf. */
  nodeStart: Int32Array;

  /** Number of packed samples in a leaf, or 0 for an internal node. */
  nodeCount: Int32Array;

  /** Tight AABB per BVH node: `[minX, minY, minZ, maxX, maxY, maxZ, ...]`. */
  nodeBounds: Float64Array;

  /** Original sample indices packed contiguously by BVH leaf order. */
  samples: Int32Array;

  /** Sample positions packed contiguously by BVH leaf order, 3 doubles each. */
  places: Float64Array;
}
