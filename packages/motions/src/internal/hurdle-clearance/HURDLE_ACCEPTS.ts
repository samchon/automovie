import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

/** The incoming run cut accepted by the hurdle clearance. */
export const HURDLE_ACCEPTS: IAutoMovieMotionHumanActionLaw["accepts"] = {
  run: [
    {
      window: { start: 0, end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: 0.1,
    },
  ],
};
