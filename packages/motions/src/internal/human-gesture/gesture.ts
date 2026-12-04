import type { IAutoMovieMotionHumanActionLaw } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";

/** Cut rules for the Everyday gesture template. */
export const gesture: {
  interrupts: IAutoMovieMotionHumanActionLaw["interrupts"];
  overlay: boolean;
} = {
  interrupts: {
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
  },
  overlay: true,
};
