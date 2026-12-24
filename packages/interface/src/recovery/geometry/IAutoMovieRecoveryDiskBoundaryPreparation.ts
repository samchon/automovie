/** Choose a private disk boundary anchor and its exact physical length. */

export namespace IAutoMovieRecoveryDiskBoundaryPreparation {
  /**
   * Result of the operation: Choose a private disk boundary anchor and exact
   * its physical length.
   */
  export interface IResult {
    /**
     * How far the border turns within the surface, in degrees, aligned with the
     * boundary cycle: 180 less the angles that its triangles fill at the vertex.
     * Negative where the surface reaches around the vertex.
     */
    turns: number[];

    /**
     * Boundary-cycle ordinals meeting the declared turning-angle feature
     * threshold.
     */
    features: number[];

    /** Boundary-cycle ordinal selected as the stable chart parameter origin. */
    anchor: number;

    /**
     * Ordered vertex indices following one admitted physical boundary cycle;
     * the first index is not repeated.
     */
    cycle: number[];

    /**
     * Exact integer edge lengths expressed in the common binary exponent of the
     * physical boundary lengths.
     */
    units: bigint[];

    /** Exact integer sum of all edge lengths in that shared binary exponent. */
    total: bigint;

    /**
     * Produces a finite number mantissa and binary shift for one nonnegative
     * exact integer length.
     */
    scaled: (value: bigint) => IResultScaledResult;

    /** Measured closed physical boundary length in millimetres. */
    perimeterMm: number;
  }

  /** The result of `scaled` of `IResult`. */
  export interface IResultScaledResult {
    /**
     * Leading at-most-53-bit numeric significand of the exact nonnegative
     * length integer.
     */
    mantissa: number;
    /**
     * Binary right-shift count used to form the numeric mantissa; retained for
     * physical scale restoration.
     */
    shift: number;
  }
}
