/** What a surface point must meet to be taken as the nearest. */
export interface INearestSurfaceLimits {
  /** The greatest distance. Without it any distance counts. */
  within?: number;

  /**
   * A distance that already settles the question of the caller. The search ends at the first
   * point this near, which need not be the nearest. Without it the nearest one is found.
   */
  enough?: number;

  /** The side that the triangles must show. Without it any side counts. */
  facing?: {
    /** A unit direction. */
    normal: ArrayLike<number>;

    /** The least cosine between that direction and a triangle's normal. */
    cosine: number;
  };
}
