/** An earlier scalar result in this scope. */
export interface IAutoMovieMotionOperandSlot {
  /** Read another command. */
  readonly type: "slot";

  /** Id of an earlier scalar command in the current definition. */
  readonly slot: string;
}
