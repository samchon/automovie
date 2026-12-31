/**
 * One region's compactly supported implicit field, fitted at rest to a part
 * of a mesh, as implicit skinning composes it (Vaillant et al. 2013).
 *
 * The field is a Hermite radial basis function distance `d(x) = sum_k
 * alpha_k r_k^3 + 3 r_k (beta_k . u_k)`, with `u_k` the offset from centre
 * `k` and `r_k` its length: zero on the surface it was fitted to and
 * negative inside. It is mapped to `[0, 1]`, 1/2 on the surface and 0 beyond
 * `radius` outside.
 */
export interface IAutoMovieImplicitRegion {
  /**
   * How to fit the field again after a shape edit, using the region's vertices
   * in mesh order and their new rest normals. Absent for a supplied field
   * that follows the region's box without resampling.
   */
  fit?: IAutoMovieImplicitRegion.IFit;

  /** Centres, `[x, y, z, ...]`, rest metres. A decoded skin may carry a `Float64Array` view. */
  centres: number[] | Float64Array;

  /** The weight of each centre's cubic. A decoded skin may carry a `Float64Array` view. */
  alphas: number[] | Float64Array;

  /**
   * The vector weight of each centre's cubic gradient, `[x, y, z, ...]`.
   * A decoded skin may carry a `Float64Array` view.
   */
  betas: number[] | Float64Array;

  /** The compact support's radius, metres. */
  radius: number;

  /**
   * Rest bounds where the field is nonzero, `[minX, minY, minZ, maxX, maxY,
   * maxZ]`, metres. A decoded skin may carry a `Float64Array` view.
   */
  bounds: number[] | Float64Array;
}

export namespace IAutoMovieImplicitRegion {
  /** Inputs retained by a fitted field beyond the mesh and region labels. */
  export interface IFit {
    /**
     * Start and end xyz in rest metres, or null for a closed cloud without
     * a segment. The segment follows the region's box in its carrier frame.
     *
     * @minItems 6
     * @maxItems 6
     */
    segment: number[] | null;

    /** Whether to close each end, start first. Ignored without a segment. */
    joined: [boolean, boolean];

    /**
     * Maximum number of sampled vertices before closing either end.
     *
     * @type uint32
     */
    samples: number;

    /** Fraction of the segment removed at each joined end. */
    cut: number;
  }
}
