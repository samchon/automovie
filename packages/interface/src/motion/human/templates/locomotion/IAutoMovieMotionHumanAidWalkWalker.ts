import type { IAutoMovieMotionHumanAidWalk } from "./IAutoMovieMotionHumanAidWalk";

/** A walker that advances during both-foot support. */
export interface IAutoMovieMotionHumanAidWalkWalker
  extends IAutoMovieMotionHumanAidWalk.ICommon {
  /** The two-handed walker. */
  kind: "walker";
}
