import type { IHumanFaceUnitsPool } from "./IHumanFaceUnitsPool";

/**
 * Compact flat preorder BVH over non-empty 2 mm surface cells admitting one
 * binding class, paired with the lazy 4.5 mm cell pool cache used for
 * bit-identical v54 pool sorting and tie-breaking.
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

  /** Sample indices packed contiguously in BVH leaf order. */
  samples: Int32Array;

  /** `[x, y, z]` coordinates packed contiguously in BVH leaf order. */
  places: Float64Array;

  /**
   * By 4.5 mm cell, inside the grid or past its edge, the samples any point in
   * the cell may count among its 33 closest, gathered on the first point that
   * needs them; `null` when no target moves any of them.
   */
  pools: Map<number, IHumanFaceUnitsPool | null>;
}
