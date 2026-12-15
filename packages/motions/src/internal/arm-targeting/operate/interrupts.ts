import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";

export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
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
