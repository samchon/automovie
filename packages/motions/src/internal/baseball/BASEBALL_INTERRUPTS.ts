import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

/** Outgoing cuts from the staged baseball position. */
export const BASEBALL_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "stand", window: "fromRelax", blend: "smooth" },
      { target: "throwObject", window: "fromRelax", blend: "quick" },
      { target: "run", window: "fromRelax", blend: "quick" },
    ],
  });
