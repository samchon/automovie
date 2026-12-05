import type { IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

/** Outgoing cuts shared by the planted chest pass and high-hand contest. */
export const COURT_CONTEST_CUTS: IAutoMovieMotionHumanPrepared["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [
      { target: "stand", window: "fromRelax", blend: "smooth" },
      { target: "ballSport", window: "fromRelax", blend: "smooth" },
      { target: "walk", window: "fromRelax", blend: "smooth" },
      { target: "stageCatch", window: "fromStroke", blend: "smooth" },
    ],
  });
