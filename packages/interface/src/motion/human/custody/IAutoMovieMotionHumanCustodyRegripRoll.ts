import type { IAutoMovieMotionFrameTargetSite } from "../../frame/IAutoMovieMotionFrameTargetSite";

/**
 * The prop rolled across the fingers without slipping (a coin walked across
 * the hand).
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanCustodyRegripRoll {
  /** The variant. */
  type: "roll";
  /** The prop's round site it rolls on, which states its radius. */
  site: IAutoMovieMotionFrameTargetSite;
}
