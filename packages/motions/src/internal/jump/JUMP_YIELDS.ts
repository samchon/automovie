import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

/**
 * The trunk, arms and hands a layup, a jump throw, a spike or a block takes
 * while the jump carries the body by its root and legs; the jump's own trunk
 * and momentum swing show only where no overlay claims them.
 */
export const JUMP_YIELDS: IAutoMovieMotionHumanActionLaw["yields"] = [
  "trunk",
  "leftArm",
  "leftHand",
  "rightArm",
  "rightHand",
];
