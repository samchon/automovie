import type { IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { defineHumanCuts } from "../action-cuts/defineHumanCuts";

/** Outgoing cuts from a planted box-out seal into rebounding or court locomotion. */
export const BASKETBALL_BOXOUT_CUTS: IAutoMovieMotionHumanPrepared["interrupts"] =
  defineHumanCuts({
    rows: [
      { target: "rebound", window: { start: "ready", end: 1 }, blend: "smooth" },
      { target: "jump", window: { start: "ready", end: 1 }, blend: "smooth" },
      { target: "stageCatch", window: { start: "ready", end: 1 }, blend: "smooth" },
      { target: "stand", window: "fromRelax", blend: "smooth" },
      { target: "walk", window: "fromRelax", blend: "smooth" },
      { target: "run", window: "fromRelax", blend: "smooth" },
      { target: "guard", window: "fromRelax", blend: "smooth" },
      { target: "ballSport", window: "fromRelax", blend: "smooth" },
    ],
  });
