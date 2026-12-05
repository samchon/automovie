import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";
import { AutoMovieMotionHumanCut } from "../../../authoring/AutoMovieMotionHumanCut";

/**
 * Cancel table: a crossing completes before anything else.
 */
export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
  stand: [
    {
      window: { start: "trailContact", end: 1 },
      kind: "inertialize",
      entry: 0,
    },
  ],
  walk: [
    {
      window: { start: "trailContact", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: AutoMovieMotionHumanCut.blend("deliberate"),
    },
  ],
};
