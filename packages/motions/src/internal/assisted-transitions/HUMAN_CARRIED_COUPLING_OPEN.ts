import type { IAutoMovieMotionHumanCarried } from "@automovie/interface";

/**
 * The carries that have another side, in the order of `PAIRED`.
 */
export const HUMAN_CARRIED_COUPLING_OPEN: readonly IAutoMovieMotionHumanCarried.Carry[] = [
  "supported",
  "twoHandSeat",
  "fourHandSeat",
];
