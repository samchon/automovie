import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";

import { defineHumanCuts } from "../action-cuts/defineHumanCuts";

export const RELEASE_CUTS: IAutoMovieMotionHumanPreparedCuts =
  defineHumanCuts({
    rows: [
      { target: "run", window: { start: "release", end: 1 }, blend: 0.25 },
      { target: "any", window: { start: "release", end: 1 }, blend: "smooth" },
    ],
  });
