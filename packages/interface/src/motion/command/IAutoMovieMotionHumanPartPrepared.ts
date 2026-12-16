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
}
