import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

/**
 * Cancel table: a dive or slide is left once it has come to rest.
 */
export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
  any: [
    { window: { start: "landed", end: 1 }, kind: "inertialize", entry: 0 },
  ],
};
