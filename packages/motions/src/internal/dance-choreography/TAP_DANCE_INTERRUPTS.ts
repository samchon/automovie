import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

/**
 * Cancel table: from the last beat, into standing, another tap step or a
 * dance.
 */
export const TAP_DANCE_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "stand", window: "fromRelax", blend: "smooth" },
      { target: "tapDance", window: "fromRelax", blend: "smooth" },
      { target: "dance", window: "fromRelax", blend: "smooth" },
      { target: "walk", window: "fromRelax", blend: "smooth" },
    ],
  });
