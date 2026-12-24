import type { IAutoMovieMotionHumanAgainstStrikes } from "./IAutoMovieMotionHumanAgainstStrikes";
import type { IAutoMovieMotionHumanAgainstTakes } from "./IAutoMovieMotionHumanAgainstTakes";
import type { IAutoMovieMotionHumanAgainstWields } from "./IAutoMovieMotionHumanAgainstWields";

/**
 * Choose inputs from another performer's action at entry.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export type IAutoMovieMotionHumanAgainst =
  | IAutoMovieMotionHumanAgainstStrikes
  | IAutoMovieMotionHumanAgainstWields
  | IAutoMovieMotionHumanAgainstTakes;
