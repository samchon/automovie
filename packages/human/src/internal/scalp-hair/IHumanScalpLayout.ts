/** Explicit cut styling and sampling controls, independent of pigment. */
export interface IHumanScalpLayout {
  /**
   * Number of meridian intervals from the hairline to the single pole.
   *
   * @type uint32
   * @minimum 1
   */
  readonly rings: number;

  /**
   * Guides around the hairline, decreasing toward the crown.
   *
   * @type uint32
   * @minimum 3
   */
  readonly sectors: number;

  /**
   * Tangent-plane width allocated to the full set of atlas strokes in metres.
   * Independent subdivisions share it equally.
   *
   * @exclusiveMinimum 0
   */
  readonly width: number;

  /**
   * Exit angle above the tangent plane at the hairline, in radians.
   * The swept layout uses it as the upper limit across the cap.
   *
   * @exclusiveMinimum 0
   * @exclusiveMaximum 1.5707963267948966
   */
  readonly rise: number;

  /**
   * Swept sampling, which the short cut requires. The regular ring layout
   * remains a geometric control for the crop.
   */
  readonly sweep?: {
    /** Divide each strip budget across independent roots and disjoint UV ranges. */
    readonly bundles?: 1 | 3;
    /** Hairline polar extent from the superior pole for each azimuth, radians. */
    readonly boundary: (azimuth: number) => number;
    /**
     * Least emergence angle above the tangent plane, radians.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1.5707963267948966
     */
    readonly minimumRise: number;
    /** Mean rotation of the styled growth around the surface normal, radians. */
    readonly turn: number;
    /**
     * Half range of angular dispersion around the mean, radians.
     *
     * @minimum 0
     * @maximum 3.141592653589793
     */
    readonly spread: number;
  };
}
