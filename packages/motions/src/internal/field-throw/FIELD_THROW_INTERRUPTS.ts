import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

/** Outgoing cuts into standing and walking from the event's recovery window. */
export const FIELD_THROW_INTERRUPTS: IAutoMovieMotionHumanActionLaw["interrupts"] = {
  stand: [
    {
      window: { start: "recover", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: 0.25,
    },
  ],
  walk: [
    {
      window: { start: "recover", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: 0.25,
    },
  ],
};
