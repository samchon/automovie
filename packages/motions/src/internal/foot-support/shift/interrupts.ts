import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";
import { AutoMovieMotionHumanCut } from "../../../authoring/AutoMovieMotionHumanCut";

/**
 * Cancel table: after setting down a shift may continue sitting.
 */
export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
  rise: [
    {
      window: { start: "seatContact", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: AutoMovieMotionHumanCut.blend("deliberate"),
    },
  ],
  shift: [
    {
      window: { start: "seatContact", end: 1 },
      kind: "inertialize",
      entry: 0,
    },
  ],
};
