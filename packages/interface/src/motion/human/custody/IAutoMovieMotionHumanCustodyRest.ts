import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";

/**
 * Set down to rest on a surface or at a world pose.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanCustodyRest {
  /** The variant's tag: `rest`. */
  type: "rest";
  /** The frame the prop's resting pose is taken in. */
  on: IAutoMovieMotionFrameTarget;
}
