/** A reference to a complete part outcome, including any findings. */
export interface IAutoMovieMotionHumanPartPrepared {
  /** Where the outcome comes from. */
  readonly type: "prepared";

  /** Earlier human command whose admitted part is reused in this scope. */
  readonly command: string;
  /** "base" or a named stage or part of that command. */
  readonly slot: string;

  /**
   * Earlier outcomes that must succeed before reading the binding.
   * A suppressed result has no value, events or diagnostics.
   */
  readonly requires?: readonly string[];
}
