/**
 * The condition of `IAutoMovieMotionHumanBinding.instead` that holds when
 * exactly one foot bears as the action is entered, and fails when both feet
 * bear or neither does.
 *
 * It chooses a whole binding by the footing the action is entered on, as
 * `IAutoMovieMotionHumanPartOneFooted` chooses an operation and
 * `IAutoMovieMotionHumanPhasesOneFooted` a length.
 *
 * @example
 *   // A layup off the one foot the run leaves on, else off two feet.
 *   const instead: IAutoMovieMotionHumanWhenOneFooted = { type: "oneFooted" };
 */
export interface IAutoMovieMotionHumanWhenOneFooted {
  /** The variant's tag. */
  readonly type: "oneFooted";
}
