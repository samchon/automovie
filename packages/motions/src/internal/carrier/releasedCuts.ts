import type { IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/index";

/** Standing and walking are free of the carrier once the hold ends. */
export const releasedCuts: IAutoMovieMotionHumanPrepared["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "stand",
        window: { start: "release", end: 1 },
        blend: "deliberate",
      },
      {
        target: "walk",
        window: { start: "release", end: 1 },
        blend: "deliberate",
      },
    ],
  });
