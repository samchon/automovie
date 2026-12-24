import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanEffector } from "../templates/interaction/IAutoMovieMotionHumanEffector";
import type { IAutoMovieMotionHumanTrace } from "../templates/interaction/IAutoMovieMotionHumanTrace";

/**
 * Once round a closed path (a stir, a circle wiped).
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanRepeatTrace {
  /** The variant's tag: `trace`. */
  type: "trace";
  /** The point that follows the path. */
  effector: IAutoMovieMotionHumanEffector;
  /** The path, closed. */
  path: IAutoMovieMotionHumanTrace.IPath;
  /** Its frame. */
  frame: IAutoMovieMotionFrameTarget;
}
