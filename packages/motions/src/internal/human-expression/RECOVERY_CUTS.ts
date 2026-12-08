import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

export const RECOVERY_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "stand", window: { start: "recover", end: 1 }, blend: "smooth" },
      {
        target: "gesture",
        window: { start: "recover", end: 1 },
        blend: "smooth",
      },
    ],
  });
