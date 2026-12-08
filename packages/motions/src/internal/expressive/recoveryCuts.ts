import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/index";

/** Stand or walk once the last held beat ends. */
export function recoveryCuts(start: string): IAutoMovieMotionHumanPreparedCuts {
  return AutoMovieMotionHumanCut.table({
    rows: [
      { target: "stand", window: { start, end: 1 }, blend: "deliberate" },
      { target: "walk", window: { start, end: 1 }, blend: "deliberate" },
    ],
  });
}
