/**
 * Placement and shaft law of both lash rows on one eye.
 *
 * Lengths are metres on the lid, independent of camera and raster. Angles
 * are radians in the root frame `IHumanLashRoot` documents.
 */
export interface IHumanLashLaw {
  /** The upper lid's row. */
  upper: IHumanLashLaw.IRow;

  /** The lower lid's row. */
  lower: IHumanLashLaw.IRow;

  /**
   * Circular-arc pieces per shaft. Each piece takes the curvature at its
   * midpoint, so the shaft turns by exactly its curl.
   *
   * @type uint32
   * @minimum 1
   */
  segments: number;

  /**
   * Least anterior-to-posterior depth of the lid margin that carries a lash,
   * metres. The root frame reads its outward axis across that depth.
   *
   * @exclusiveMinimum 0
   */
  minimumShelfDepth: number;
}
export namespace IHumanLashLaw {
  /** One lid's lashes. */
  export interface IRow {
    /**
     * Lash-free margin from the medial canthus, metres.
     *
     * @minimum 0
     */
    medialExclusion: number;

    /**
     * Lash-free margin before the lateral canthus, metres.
     *
     * @minimum 0
     */
    lateralExclusion: number;

    /**
     * Lashes per metre of margin at the middle of the lash-bearing span.
     *
     * @exclusiveMinimum 0
     */
    density: number;

    /**
     * Density at both ends of the span, as a fraction of `density`.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    cornerDensity: number;

    /**
     * Fraction of a root's nominal spacing its position may move.
     *
     * @minimum 0
     * @exclusiveMaximum 0.5
     */
    jitter: number;

    /**
     * The row's longest lash over the authored longest upper lash.
     *
     * @exclusiveMinimum 0
     */
    lengthRatio: number;

    /**
     * Nominal length at both ends of the span over the row's longest.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    shortest: number;

    /**
     * Fraction of the span, from its medial end, where lashes are longest.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
    peak: number;

    /**
     * Greatest fraction by which one lash falls short of its nominal length.
     *
     * @minimum 0
     * @exclusiveMaximum 1
     */
    lengthSpread: number;

    /** Angle of the root direction from the margin plane, away from the fissure. */
    lift: number;

    /**
     * Greatest change of one lash's lift.
     *
     * @minimum 0
     */
    liftSpread: number;

    /** Turn of the shaft from root to tip, away from the fissure. */
    curl: number;

    /**
     * Greatest change of one lash's curl.
     *
     * @minimum 0
     */
    curlSpread: number;

    /**
     * Tip curvature over root curvature; curvature falls linearly along the
     * shaft.
     *
     * @exclusiveMinimum 0
     */
    curvatureRatio: number;

    /** Turn towards the lateral canthus at the lateral end of the span. */
    fan: number;

    /**
     * Greatest change of one lash's fan.
     *
     * @minimum 0
     */
    fanSpread: number;

    /**
     * Shaft diameter at the root, metres.
     *
     * @exclusiveMinimum 0
     */
    diameter: number;

    /**
     * Tip radius over root radius.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    taper: number;

    /**
     * Fraction of the shaft from the root where the taper starts.
     *
     * @minimum 0
     * @exclusiveMaximum 1
     */
    taperStart: number;
  }
}
