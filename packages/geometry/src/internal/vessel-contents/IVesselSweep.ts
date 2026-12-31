/** Room for one sweep of a vessel along a direction. A sweep writes all that it reads. */
export interface IVesselSweep {
  /** Height of each corner along the direction, metres. */
  readonly heights: Float64Array;

  /** The heights from the lowest up, as many as the sweep returns. Heights that lie very close are one. */
  readonly levels: Float64Array;

  /** Which level each corner has, the last one that is not above it. */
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

  /** Running normalized-height cubic coefficients `(a0, a1, a2, a3)` per slab written by `sweepVessel`. */
  readonly cubics?: Float64Array;

  /** Lowest height used for the last `sweepVessel` pass, metres. */
  low?: number;

  /** Reciprocal height span `1 / span` used for the last `sweepVessel` pass, 1/metres. */
  invSpan?: number;
}
