/**
 * Nearly flat connected patches of a rest surface, the units charts grow by,
 * with the triangle adjacency they were found on.
 */
export interface IHumanSkinFacets {
  /** Number of facets. */
  readonly count: number;

  /** Facet per triangle, or -1 for a triangle without area. */
  readonly facet: Int32Array;

  /** Row starts into {@link triangles} per facet, one more than facets. */
  readonly offsets: Int32Array;

  /** Triangle numbers, grouped by facet. */
  readonly triangles: Int32Array;

  /** Area per facet, square metres. */
  readonly area: Float64Array;

  /** Unit area-weighted mean normal per facet, three numbers. */
  readonly normals: Float64Array;

  /** Mean triangle centroid per facet, metres, three numbers. */
  readonly centroids: Float64Array;

  /**
   * Ten sums per facet over its triangles' corners: count, x, y, z, xx, xy,
   * xz, yy, yz and zz.
   */
  readonly moments: Float64Array;

  /** Unit normal per triangle, three numbers; zero without area. */
  readonly faces: Float64Array;

  /**
   * Corner slot of the facing half-edge per half-edge, or -1 where the surface
   * ends: at an open or non-manifold edge, another group or a triangle without
   * area. Half-edge `3 t + k` runs from corner `k` to corner `(k + 1) % 3`.
   */
  readonly opposite: Int32Array;

  /** Length per half-edge, metres. */
  readonly lengths: Float64Array;
}
