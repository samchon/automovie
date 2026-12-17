import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

import { defineHumanCuts } from "../action-cuts/defineHumanCuts";

/** Standing back up is open until the seat bears, and rising from there on. */
export const SIT_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] =
  defineHumanCuts({
    rows: [
      {
        target: "stand",
        window: { start: 0, end: "seatContact" },
        blend: "deliberate",
      },
      {
        target: "rise",
        window: { start: "seatContact", end: 1 },
        blend: "deliberate",
      },
      { target: "shift", window: { start: "seated", end: 1 } },
      { target: "any", window: { start: "seated", end: 1 } },
    ],
  });
