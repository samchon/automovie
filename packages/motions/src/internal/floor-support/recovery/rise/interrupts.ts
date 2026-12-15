import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";

/**
 * Cancel table: a rise cut before seat-off returns to sitting; after standing
 * it may become anything a stand can.
 */
export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
  sit: [
    {
      window: { start: 0, end: "seatOff" },
      kind: "inertialize",
      entry: 0,
      blend: AutoMovieMotionHumanCut.blend("deliberate"),
    },
  ],
  stand: [
    { window: { start: "standing", end: 1 }, kind: "inertialize", entry: 0 },
  ],
  walk: [
    {
      window: { start: "standing", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: AutoMovieMotionHumanCut.blend("deliberate"),
    },
  ],
};
