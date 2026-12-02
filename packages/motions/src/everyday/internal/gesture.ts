import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

/** Cut rules for the Everyday gesture template. */
export namespace gesture {
  /*
   * Cancel table.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    stand: [
      {
        window: { start: 0, end: "strokeStart" },
        kind: "inertialize",
        entry: 0,
      },
      { window: { start: "strokeEnd", end: 1 }, kind: "inertialize", entry: 0 },
    ],
    walk: [
      {
        window: { start: 0, end: "strokeStart" },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("deliberate"),
      },
      {
        window: { start: "strokeEnd", end: 1 },
        kind: "inertialize",
        entry: 0,
        blend: AutoMovieMotionHumanCut.blend("deliberate"),
      },
    ],
    look: [
      { window: { start: "strokeEnd", end: 1 }, kind: "inertialize", entry: 0 },
    ],
    gesture: [
      { window: { start: "retract", end: 1 }, kind: "inertialize", entry: 0 },
    ],
  };

  /*
   * A gesture may be performed over a carrier: it claims the moving arms with
   * their hands, and the head or the trunk when its kind moves them.
   */
  export const overlay: boolean = true;
}
