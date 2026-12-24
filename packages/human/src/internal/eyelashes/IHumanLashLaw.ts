/**
 * Placement and shaft law of both lash rows on one eye.
 *
 * Lengths are metres on the lid, independent of camera and raster. Angles are
 * radians in the face's own frame.
 */
export interface IHumanLashLaw {
  /** The upper lid's row. */
  upper: IHumanLashLaw.IRow;

  /** The lower lid's row. */
  lower: IHumanLashLaw.IRow;

  /**
   * Straight pieces per shaft.
   *
   * @type uint32
   * @minimum 1
   */
  segments: number;

  /**
   * Depth of a lid margin from its back edge on the globe to its front edge,
   * metres.
   *
   * @exclusiveMinimum 0
   */
  margin: number;

  /**
   * Lash-free front edge from the medial canthus, metres.
   *
   * @minimum 0
   */
  medialExclusion: number;

  /**
   * Lash-free front edge before the lateral canthus, metres.
   *
   * @minimum 0
   */
  lateralExclusion: number;
}
export namespace IHumanLashLaw {
  /** One lid's lashes. */
  export interface IRow {
    /**
     * Ranks of follicles, one behind the other.
     *
     * @type uint32
     * @minimum 1
     */
    ranks: number;

    /**
     * Lashes on a millimetre of the margin that carries any.
     *
     * @exclusiveMinimum 0
     */
    perMm: number;

    /**
     * Share of the follicles that carry a lash.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    active: number;

    /**
     * Length over that of the upper row.
     *
     * @exclusiveMinimum 0
     */
    length: number;

    /**
     * Mean shaft diameter at the root, metres.
     *
     * @exclusiveMinimum 0
     */
    diameter: number;

    /** Mean angle of the root from straight ahead, away from the fissure. */
    angle: number;

    /**
     * Standard deviation of that angle.
     *
     * @minimum 0
     */
    angleSpread: number;

    /** Mean turn of the shaft from root to tip, away from the fissure. */
    curl: number;
  }
}
