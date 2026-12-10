import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

export const RECOVERY_CUTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "any", window: { start: "recover", end: 1 }, blend: "smooth" },
    ],
  });
