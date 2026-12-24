import type { IAutoMovieMotionFrameTargetSite } from "../../frame/IAutoMovieMotionFrameTargetSite";

/**
 * The prop passed from the giving hand (`IRegrip.side`) to the performer's
 * other hand (a fork passed to the right hand at the American switch); for a
 * pass to another performer, use `give` and `receive`.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanCustodyRegripPass {
  /** The variant. */
  type: "pass";
  /**
   * The prop's site the receiving hand grips; not the site the giving hand
   * holds.
   */
  site: IAutoMovieMotionFrameTargetSite;
  /**
   * The turn about that site's +X during the pass, degrees, right-handed (a
   * fork turned tines up); none when absent.
   */
  turn?: number;
}
