import type { IAutoMovieMotionHumanBalance } from "@automovie/interface";

/**
 * Once the seat releases, the feet bear the pelvis until standing (Schenkman
 * et al., 1990, Phys Ther 70:638).
 */
export const balance: IAutoMovieMotionHumanBalance = {
  by: "hips",
  from: { event: "seatOff" },
  to: { event: "standing" },
};
