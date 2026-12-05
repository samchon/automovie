import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";
import { AutoMovieMotionHumanCut } from "../../../authoring/AutoMovieMotionHumanCut";

/**
 * Cancel table: from the end, into standing, walking, another handspring or a
 * salto.
 */
export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "stand", window: "fromRelax", blend: "smooth" },
      { target: "walk", window: "fromRelax", blend: "smooth" },
      { target: "handspring", window: "fromRelax", blend: "smooth" },
      { target: "salto", window: "fromRelax", blend: "smooth" },
    ],
  });
