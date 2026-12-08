import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

/** Stand or walk once the last contact has ended. */
export function recoveredCuts(window: string): IAutoMovieMotionHumanPreparedCuts {
  return AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "stand",
        window: { start: window, end: 1 },
        blend: "deliberate",
      },
      { target: "walk", window: { start: window, end: 1 }, blend: "deliberate" },
    ],
  });
}
