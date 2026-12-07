import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

/** The cut from a rope landing into standing, keeping the stance foot. */
export const ROPE_LANDING_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "stand",
        window: "fromRelax",
        keep: ["stanceFoot"],
        blend: "smooth",
      },
    ],
  });
