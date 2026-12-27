/** Room for one sweep of a vessel along a direction. A sweep writes all that it reads. */
export interface IVesselSweep {
  /** Height of each corner along the direction, metres. */
  readonly heights: Float64Array;

  /** The distinct heights from the lowest up, as many as the sweep returns. */
  readonly levels: Float64Array;

  /** Which level each corner has. */
  readonly ranks: Int32Array;

  /** Area that each triangle shows along the direction, square metres. */
  readonly shown: Float64Array;

  /**
   * Greatest volume below any level up to the next one after each, cubic metres. It never falls, even
   * where the rounding of the volume does.
   */
  readonly reached: Float64Array;

  /** Changes of the four coefficients of the volume at each level, one row after the other. */
  readonly changes: Float64Array;
}
