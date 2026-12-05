import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

/**
 * Cancel table: any beat ends a step.
 */
export const DANCE_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "stand", window: "anytime", blend: "smooth" },
      { target: "dance", window: "anytime", blend: "smooth" },
      { target: "walk", window: "anytime", blend: "smooth" },
    ],
  });
