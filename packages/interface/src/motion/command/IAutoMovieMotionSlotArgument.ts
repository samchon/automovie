/**
 * Supply an earlier scalar or movement result to a selected child.
 *
 * For a direct call, reads required by the selected outputs or mandatory
 * effects retain caller declaration order. Resolve a conditional argument
 * after its branch or repetition guard succeeds, before that invocation's
 * effects. An unused port alone cannot force its arguments.
 */
export interface IAutoMovieMotionSlotArgument {
  /** Bind an earlier result of the same kind. */
  readonly type: "slot";

  /**
   * Earlier scalar, leggedMove or ackermannDrive producer in the caller.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly slot: number;

  /** Matching local parameter name in the called scope. */
  readonly target: string;
}
