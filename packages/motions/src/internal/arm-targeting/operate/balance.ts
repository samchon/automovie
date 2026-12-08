import type { IAutoMovieMotionHumanBalance } from "@automovie/interface";

/**
 * The hand drives the part from strokeStart to strokeEnd. The caller selects
 * the body part that supplies the balancing motion.
 */
export const balance: IAutoMovieMotionHumanBalance = {
  from: { event: "strokeStart" },
  to: { event: "strokeEnd" },
};
