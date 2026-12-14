import type { IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { defineHumanCuts } from "../action-cuts/defineHumanCuts";

/** Outgoing cuts from a planted box-out seal into rebounding or court locomotion. */
export const BASKETBALL_BOXOUT_CUTS: IAutoMovieMotionHumanPrepared["interrupts"] =
  defineHumanCuts({
    rows: [
      { target: "rebound", window: { start: "ready", end: 1 }, blend: "smooth" },
      { target: "jump", window: { start: "ready", end: 1 }, blend: "smooth" },
      { target: "layup", window: { start: "ready", end: 1 }, blend: "smooth" },
      {
        target: "stageCatch",
        window: { start: "ready", end: 1 },
        blend: "smooth",
      },
      { target: "ready", window: { start: "ready", end: 1 }, blend: "smooth" },
      { target: "walk", window: { start: "ready", end: 1 }, blend: "smooth" },
      { target: "run", window: { start: "ready", end: 1 }, blend: "smooth" },
      { target: "guard", window: { start: "ready", end: 1 }, blend: "smooth" },
      {
        target: "ballSport",
        window: { start: "ready", end: 1 },
        blend: "smooth",
      },
      { target: "stand", window: "fromRelax", blend: "smooth" },
    ],
  });
