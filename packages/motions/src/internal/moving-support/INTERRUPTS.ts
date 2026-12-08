import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/index";

/** Continue the same support at the authored endpoint. */
export const INTERRUPTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "rideMovingSupport",
        window: { start: "rideEnd", end: 1 },
        keep: ["stanceFoot"],
      },
    ],
  });
