import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

/**
 * Cancel table: the haul may be left at any time, the load staying where the
 * hands left it.
 */
export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
  any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
};
