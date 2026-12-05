import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";
import { AutoMovieMotionHumanCut } from "../../../authoring/AutoMovieMotionHumanCut";

/**
 * Cancel table.
 */
export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
  stand: [
    {
      window: { start: 0, end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: AutoMovieMotionHumanCut.blend("deliberate"),
    },
  ],
  bend: [
    { window: { start: "deepest", end: 1 }, kind: "inertialize", entry: 0 },
  ],
  // A pick up continues the deepest point of a bend, the body held as it
  // is lowered and the arm taken from the target over to the grip.
  pickUp: [
    { window: { start: "deepest", end: 1 }, kind: "inertialize", entry: 0 },
  ],
  // A put down continues it the same way, setting the held prop on a
  // place below the standing reach.
  putDown: [
    { window: { start: "deepest", end: 1 }, kind: "inertialize", entry: 0 },
  ],
};
