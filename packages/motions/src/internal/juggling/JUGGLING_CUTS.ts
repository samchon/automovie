import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";

import { defineHumanCuts } from "../action-cuts/defineHumanCuts";

/** Settle the stand and the juggle smoothly from the relax. */
export const JUGGLING_CUTS: IAutoMovieMotionHumanPreparedCuts = defineHumanCuts(
  {
    rows: [
      { target: "stand", window: "fromRelax", blend: "smooth" },
      { target: "juggle", window: "fromRelax", blend: "smooth" },
    ],
  },
);
