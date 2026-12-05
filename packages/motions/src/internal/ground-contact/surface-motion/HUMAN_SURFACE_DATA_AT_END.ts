import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

/**
 * Keep the feet supported at the end cut.
 *
 * Free joints carry their incoming movement into the next law.
 */
export const HUMAN_SURFACE_DATA_AT_END: IAutoMovieMotionHumanActionLaw["interrupts"] =
  {
    any: [{ window: { start: 1, end: 1 }, kind: "inertialize", entry: 0 }],
  };
