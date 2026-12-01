import type { IAutoMovieMotionHumanRegistration } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFloor } from "./AutoMovieMotionHumanFloor";

/**
 * The floor domain's table: each `AutoMovieMotionHumanFloor` template with its
 * descriptor, the data the grammar reads before it prepares one.
 */
export const AutoMovieMotionHumanFloorTable: readonly IAutoMovieMotionHumanRegistration<never>[] = [
  {
    template: AutoMovieMotionHumanFloor.roll,
    descriptor: {
      name: "roll",
      interrupts: {
        any: [{ window: { start: "risen", end: 1 }, kind: "inertialize", entry: 0 }],
      },
    },
  },
  {
    template: AutoMovieMotionHumanFloor.crabWalk,
    descriptor: {
      name: "crabWalk",
      interrupts: {
        getUp: [
          {
            window: { start: "settled", end: 1 },
            kind: "inertialize",
            entry: 0,
            blend: AutoMovieMotionHumanCut.blend("deliberate"),
          },
        ],
      },
    },
  },
  {
    template: AutoMovieMotionHumanFloor.lieOnSurface,
    descriptor: {
      name: "lieOnSurface",
      interrupts: {
        any: [{ window: { start: "settled", end: 1 }, kind: "inertialize", entry: 0 }],
      },
    },
  },
];
