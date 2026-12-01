import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanEffector } from "./IAutoMovieMotionHumanEffector";
import type { IAutoMovieMotionHumanTrace } from "./IAutoMovieMotionHumanTrace";

/** Once round a closed path (a stir, a circle wiped). */
export interface IAutoMovieMotionHumanRepeatTrace {
  type: "trace";
  /** The point that follows the path. */
  effector: IAutoMovieMotionHumanEffector;
  /** The path, closed. */
  path: IAutoMovieMotionHumanTrace.IPath;
  /** Its frame. */
  frame: IAutoMovieMotionFrameTarget;
}
