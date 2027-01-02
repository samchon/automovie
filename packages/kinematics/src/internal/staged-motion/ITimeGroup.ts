/**
 * Curves with equal times and as many passes, so that one search serves them all.
 *
 * @reference [ozz-animation](https://github.com/guillaumeblanc/ozz-animation): uniform time-bucket index for O(1) spline piece lookup.
 */
export interface ITimeGroup {
  /** Index of the shared clock in the batch cursor when a section skips other clocks. */
  readonly clock?: number;

  /** Columns in use in this section. Omitted when every component contributes. */
  readonly columns?: Int32Array;

  /** For a single reading only. The chosen piece starts at coefficient zero. */
  readonly at?: {
    readonly pass: number;
    readonly seconds: number;
    readonly outside: boolean;
  };

  /** Seconds of one pass, one more than there are pieces. */
  readonly times: Float64Array;

  /** Number of passes, 1 for curves that do not come again. */
  readonly passes: number;

  /** Duration of one pass (`times[times.length - 1] - times[0]`). */
  readonly passLength: number;

  /** Number of components of all its curves. */
  readonly width: number;

  /** Four numbers for each component, all components of piece 0 first. */
  readonly coefficients: Float64Array;

  /** What each component gains from one pass to the next. */
  readonly rises: Float64Array;

  /** Where each component goes in the list of values. */
  readonly slots: Int32Array;

  /**
   * Uniform time-bucket index (`bucketCount + 1` entries) mapping bucket `b` to
   * piece range `[bucketStart[b], bucketStart[b + 1]]`. Empty when `invBucketWidth === 0`.
   */
  readonly bucketStart: Int32Array;

  /** `bucketCount / passLength`, or `0` when the group has too few pieces to bucket or uses uniform indexing. */
  readonly invBucketWidth: number;

  /**
   * `pieceCount / passLength` when every knot is verified uniformly spaced, or `0` otherwise.
   * Enables checked O(1) arithmetic piece indexing without allocating `bucketStart`.
   */
  readonly invUniformStep?: number;
}
