import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";

import { defineHumanCuts } from "../../action-cuts/defineHumanCuts";

/** A pushed body flows into a guard once it is caught, or into a knockdown. */
export const PUSH_INTERRUPTS: IAutoMovieMotionHumanPreparedCuts = defineHumanCuts({
  rows: [
    { target: "guard", window: "fromStroke", blend: "smooth" },
    { target: "knockdown", window: "anytime", blend: "quick" },
  ],
});
