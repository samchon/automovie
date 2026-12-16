import type { IAutoMovieMotionHumanPreparedCuts } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";

/** A worn item lets the wearer stand or walk on once the hands relax. */
export const DRESS_INTERRUPTS: IAutoMovieMotionHumanPreparedCuts = {
  stand: [
    {
      window: { start: "relax", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: AutoMovieMotionHumanCut.blend("deliberate"),
    },
  ],
  walk: [
    {
      window: { start: "relax", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: AutoMovieMotionHumanCut.blend("deliberate"),
    },
  ],
};
