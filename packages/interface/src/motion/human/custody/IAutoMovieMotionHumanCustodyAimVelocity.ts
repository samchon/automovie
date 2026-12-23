import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";

/**
 * A stated release velocity.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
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
