import type { IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/index";

/** Leaving a stopped carrier can keep the first hand's grip. */
export const retentiveCuts: IAutoMovieMotionHumanPrepared["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "stand",
        window: { start: "stop", end: 1 },
        keep: ["grip"],
        blend: "deliberate",
      },
    ],
  });
