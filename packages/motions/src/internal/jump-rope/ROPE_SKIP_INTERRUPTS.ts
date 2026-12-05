import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

/**
 * The rope hop's cancel table: a stand or the next hop inertializes from its
 * end.
 */
export const ROPE_SKIP_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] = {
  stand: [{ window: { start: 1, end: 1 }, kind: "inertialize", entry: 0 }],
  ropeSkip: [{ window: { start: 1, end: 1 }, kind: "inertialize", entry: 0 }],
};
