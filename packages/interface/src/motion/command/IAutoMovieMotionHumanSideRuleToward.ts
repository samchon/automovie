import type { IAutoMovieMotionFrameTarget } from "../frame/IAutoMovieMotionFrameTarget";

/** The performer's side that a place lies on, or the other one. */
export interface IAutoMovieMotionHumanSideRuleToward {
  readonly type: "toward";

  /** The place, read as the action is entered. */
  readonly target: IAutoMovieMotionFrameTarget;

  /** Take the side away from the place. */
  readonly other?: true;
}
