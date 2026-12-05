import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

/** The round-off cuts available after the feet meet the floor. */
export const ROUND_OFF_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "stand", window: "fromRelax", blend: "smooth" },
      { target: "walk", window: "fromRelax", blend: "smooth" },
      { target: "handspring", window: "fromRelax", blend: "smooth" },
      { target: "salto", window: "fromRelax", blend: "smooth" },
    ],
  });
