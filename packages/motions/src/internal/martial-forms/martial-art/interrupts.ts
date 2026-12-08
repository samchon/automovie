import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../../authoring/AutoMovieMotionHumanCut";

/**
 * Cancel table.
 */
export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "stand", window: "fromRelax", blend: "smooth" },
      { target: "martialArt", window: "fromRelax", blend: "smooth" },
    ],
  });
