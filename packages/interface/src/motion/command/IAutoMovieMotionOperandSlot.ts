/** An earlier scalar result in this scope. */
export interface IAutoMovieMotionOperandSlot {
  /** Read another command. */
  readonly type: "slot";

  /**
   * Zero-based ordinal of an earlier scalar command.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly slot: number;
}
