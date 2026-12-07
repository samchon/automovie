import type { IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/index";

/** Both destination plants are available to a standing continuation. */
export const DOCK_CUTS: IAutoMovieMotionHumanPrepared["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      {
        target: "stand",
        window: { start: "trailContact", end: 1 },
        keep: ["stanceFoot"],
      },
      {
        target: "walk",
        window: { start: "trailContact", end: 1 },
        keep: ["stanceFoot"],
      },
    ],
  });
