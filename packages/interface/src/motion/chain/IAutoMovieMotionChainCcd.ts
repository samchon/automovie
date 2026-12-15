import type { IAutoMovieMotionChain } from "./IAutoMovieMotionChain";

/**
 * Cyclic coordinate descent, tip to root, for a chain of hinges (a crane's
 * boom sections, a robot arm). It turns the links nearest the tip most.
 */
export interface IAutoMovieMotionChainCcd
  extends IAutoMovieMotionChain.ISolver {
  /** The variant. */
  type: "ccd";
}
