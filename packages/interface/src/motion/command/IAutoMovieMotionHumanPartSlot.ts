/** A reference to a complete part outcome, including any findings. */
export interface IAutoMovieMotionHumanPartSlot {
  /** Where the outcome comes from. */
  readonly type: "slot";

  /**
   * Earlier outcome in this composition. The base is zero, followed by stages and parts.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly slot: number;

  /**
   * Require all listed outcomes to succeed before publishing this reference.
   * A suppressed reference has no events, findings or dependent value.
   */
  readonly requires?: readonly number[];

  /** Omit a successful reference's events only from this publication. */
  readonly events?: "omit";
}
