import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";
import { AutoMovieMotionHumanCut } from "../../../../authoring/AutoMovieMotionHumanCut";

/**
 * Cancel table: a stagger flows into a guard or a knockdown.
 */
export const STAGGER_ACTION_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "guard", window: "fromStroke", blend: "smooth" },
      { target: "knockdown", window: "anytime", blend: "quick" },
    ],
  });
