import type { IAutoMovieMotionFrameTargetSite } from "../../frame/IAutoMovieMotionFrameTargetSite";

/**
 * The prop rolled across the fingers without slipping (a coin walked across
 * the hand).
 */
export interface IAutoMovieMotionHumanCustodyRegripRoll {
  /** The variant. */
  type: "roll";
  /** The prop's round site it rolls on, which states its radius. */
  site: IAutoMovieMotionFrameTargetSite;
}
