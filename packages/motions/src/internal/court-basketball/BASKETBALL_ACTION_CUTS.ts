import type { IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { defineHumanCuts } from "../action-cuts/defineHumanCuts";

/** Smooth outgoing cuts after a basketball shot, layup, or rebound lands. */
export const BASKETBALL_ACTION_CUTS: IAutoMovieMotionHumanPrepared["interrupts"] =
  defineHumanCuts({
    rows: (
      [
        "stand",
        "walk",
        "run",
        "ballSport",
        "chestPass",
        "dribble",
        "guard",
        "ready",
        "jump",
        "jumpShot",
        "layup",
        "rebound",
        "boxOut",
        "stageCatch",
      ] as const
    ).map((target) => ({
      target,
      window: { start: "touchdown", end: 1 },
      blend: "smooth" as const,
    })),
  });
