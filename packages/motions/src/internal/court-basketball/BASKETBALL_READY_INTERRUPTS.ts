import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

/** Any later court beat may take over the stance at once. */
export const BASKETBALL_READY_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] = {
  any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
};
