import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/index";

export const TRANSFER_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "rideMovingSupport",
        window: { start: "boarded", end: 1 },
        keep: ["stanceFoot"],
      },
    ],
  });
