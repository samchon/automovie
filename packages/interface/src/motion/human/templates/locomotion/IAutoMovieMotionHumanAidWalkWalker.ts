import type { IAutoMovieMotionHumanAidWalk } from "./IAutoMovieMotionHumanAidWalk";

/**
 * A walker that advances during both-foot support.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanAidWalkWalker
  extends IAutoMovieMotionHumanAidWalk.ICommon {
  /** The two-handed walker. */
  kind: "walker";
}
