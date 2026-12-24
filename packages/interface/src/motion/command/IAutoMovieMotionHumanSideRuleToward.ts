import type { IAutoMovieMotionFrameTarget } from "../frame/IAutoMovieMotionFrameTarget";

/**
 * The performer's side that a place lies on, or the other one.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanSideRuleToward {
  readonly type: "toward";

  /** The place, read as the action is entered. */
  readonly target: IAutoMovieMotionFrameTarget;

  /** Take the side away from the place. */
  readonly other?: true;
}
