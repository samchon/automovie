import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

/** Outgoing cuts available from the lead foot's touchdown. */
export const HURDLE_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] = {
  run: [
    {
      window: { start: "touchdown", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: 0.1,
    },
  ],
  stand: [
    {
      window: { start: "touchdown", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: 0.2,
    },
  ],
};
