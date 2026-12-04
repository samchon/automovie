import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

/** Incoming approach cuts admitted into the field throw. */
export const FIELD_THROW_ACCEPTS: IAutoMovieMotionHumanActionLaw["accepts"] = {
  run: [
    {
      window: { start: 0, end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: 0.1,
    },
  ],
};
