import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";

/** A stated release velocity. */
export interface IAutoMovieMotionHumanCustodyAimVelocity {
  /** The variant. */
  type: "velocity";
  /** The velocity at release, metres per second, in the axes of `frame`. */
  velocity: IAutoMovieVector3;
  /**
   * The frame whose axes the velocity is in, read at the release; the world's
   * when absent.
   */
  frame?: IAutoMovieMotionFrameTarget;
}
