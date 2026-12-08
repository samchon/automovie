import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/index";

export const INTERRUPTS: IAutoMovieMotionHumanPreparedCuts =
  AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "stand",
        window: { start: "arrive", end: 1 },
        keep: ["grip"],
      },
    ],
  });
