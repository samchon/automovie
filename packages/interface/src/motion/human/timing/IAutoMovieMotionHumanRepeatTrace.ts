import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanEffector } from "../templates/interaction/IAutoMovieMotionHumanEffector";
import type { IAutoMovieMotionHumanTrace } from "../templates/interaction/IAutoMovieMotionHumanTrace";

/** Once round a closed path (a stir, a circle wiped). */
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
