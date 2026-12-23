import type { IAutoMovieMotionFrameTargetSite } from "../../frame/IAutoMovieMotionFrameTargetSite";

/**
 * The prop moved in a still hand to the grip another of its sites takes (a
 * pen turned into a writing grip).
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanCustodyRegripShift {
  /** The variant. */
  type: "shift";
  /** The prop's site the hand ends on. */
  site: IAutoMovieMotionFrameTargetSite;
}
