import type { IAutoMovieMotionHumanBalance } from "@automovie/interface";

/* Plan the approach, supported stroke and release of an operated mechanism. */
/*
 * The hand drives the part from strokeStart to strokeEnd. The caller selects
 * the body part that supplies the balancing motion.
 */
export const humanOperateBalance: IAutoMovieMotionHumanBalance = {
  from: { event: "strokeStart" },
  to: { event: "strokeEnd" },
};
