import type { IAutoMovieMotionHumanKiss } from "@automovie/interface";

/**
 * The regions a kiss turns the head for, so the noses stay clear.
 */
export const HUMAN_KISS_TURNED: readonly IAutoMovieMotionHumanKiss.IParams["region"][] = [
  "cheekLeft",
  "cheekRight",
  "mouth",
];
