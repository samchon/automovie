import type { IAutoMovieMotionHumanCarried } from "@automovie/interface";

/**
 * The carry whose other side each second-helper carry is, the inverse of
 * `PAIRED`.
 */
export const HUMAN_CARRIED_COUPLING_FIRST: Readonly<
  Partial<
    Record<
      IAutoMovieMotionHumanCarried.Carry,
      IAutoMovieMotionHumanCarried.Carry
    >
  >
> = {
  supportedLeft: "supported",
  twoHandSeatRight: "twoHandSeat",
  fourHandSeatRight: "fourHandSeat",
};
