/**
 * Compact flat preorder BVH over non-empty 2 mm surface cells admitting one
 * binding class, enabling direct single-pass 33-NN traversal with zero
 * full-pool sorting and lazy 4.5 mm border-cell mover lookup.
 */
export interface IHumanFaceUnitsGrid {
  /** Lowest coordinate corner of the admitted samples, metres. */
  lo: number[];

  /** Left child index per BVH node (`-1` for leaves). */
  nodeLeft: Int32Array;

  /** Right child index per BVH node (`-1` for leaves). */
  nodeRight: Int32Array;

  /** Start index into packed `samples` / `places` for leaves. */
  nodeStart: Int32Array;

  /** Sample count for leaves (`0` for interior nodes). */
  nodeCount: Int32Array;

  /** Flat `[minX, minY, minZ, maxX, maxY, maxZ]` tight AABB per BVH node. */
  nodeBounds: Float64Array;

  /** `1` if any sample in this BVH subtree moves in some target, else `0`. */
  nodeHasMover: Uint8Array;

  /** Sample indices packed contiguously in BVH leaf order. */
  samples: Int32Array;

  /** `[x, y, z]` coordinates packed contiguously in BVH leaf order. */
  places: Float64Array;

  /**
   * Cached 4.5 mm cell mover verdict consulted only for static-neighbourhood
   * vertices whose 33 nearest samples all have `movers[s] === 0`.
   */
  moverCells: Map<number, boolean>;
}
