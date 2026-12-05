import type { IAutoMovieMotionHumanBalance } from "@automovie/interface";

/**
 * A requested shift uses the pelvis over the feet throughout the bend.
 */
export const balance: IAutoMovieMotionHumanBalance = {
  by: "hips",
  from: { event: "start" },
  to: { event: "end" },
};
