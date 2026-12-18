import type { IAutoMovieMotionHumanCarried } from "@automovie/interface";

/** The first helper's carry, by the carry its second helper names. */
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
