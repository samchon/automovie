/** A coordinate of a body of the staging. A share stands for several. */
export interface IAutoMovieResolvedCoordinateUse {
  /** Number of the body. */
  readonly body: number;

  /** Numbers of the coordinates in the body's rig. */
  readonly coordinates: Int32Array;

  /**
   * The part of each in the whole, which sums to 1, or `null` when comfort or
   * inertia and the ranges decide it.
   */
  readonly shares: Float64Array | null;
}
