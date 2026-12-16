/** A reference to a complete part outcome, including any findings. */
export interface IAutoMovieMotionHumanPartPrepared {
  /** Where the outcome comes from. */
  readonly type: "prepared";

  /**
   * Index in the current binding’s prepared parts.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly index: number;

  /**
   * Earlier outcomes that must succeed before reading the binding.
   * A suppressed result has no value, events or diagnostics.
   */
  readonly requires?: readonly number[];
}
