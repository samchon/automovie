/** A declared instant, or a fixed time after or before it. */
export interface IAutoMovieInstantNamed {
  /** The variant. */
  readonly type: "instant";

  /** Id of an instant statement. */
  readonly id: string;

  /** Seconds after it, negative for before. Absent, 0. */
  readonly offset?: number;

  /**
   * Pass of the cycle that owns the instant, from 0. A negative number counts
   * back from the last pass. Absent inside that cycle, it is the same pass.
   * Absent outside it, the reference is refused.
   *
   * @multipleOf 1
   */
  readonly pass?: number;
}
