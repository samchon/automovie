import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

/** The bearing hands, laid by the first stance's solve and kept there. */
export const HANDS: readonly IAutoMovieMotionHumanSupport.IContact[] = [
  { part: "leftHand", kind: "bear" },
  { part: "rightHand", kind: "bear" },
];
