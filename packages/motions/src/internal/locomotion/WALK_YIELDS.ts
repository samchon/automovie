import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

/**
 * What a gait lets an overlay take: the arms it would swing, the hands and
 * the head.
 */
export const WALK_YIELDS: IAutoMovieMotionHumanActionLaw["yields"] = [
  "head",
  "leftHand",
  "rightHand",
  "leftArm",
  "rightArm",
];
