import type {
  IAutoMovieMotionHumanFasten,
  IAutoMovieMotionHumanRegistration,
} from "@automovie/interface";

import { AutoMovieMotionHumanHandling } from "./AutoMovieMotionHumanHandling";

/**
 * The handling templates' rows: each template and what the grammar reads of it
 * before it prepares.
 */
export const AutoMovieMotionHumanHandlingTable: {
  button: IAutoMovieMotionHumanRegistration<IAutoMovieMotionHumanFasten>;
  zip: IAutoMovieMotionHumanRegistration<IAutoMovieMotionHumanFasten>;
} = {
  button: {
    template: AutoMovieMotionHumanHandling.fasten,
    descriptor: {
      name: "button",
      family: "fasten",
      // Once the button is through, the hands may leave for anything.
      interrupts: {
        any: [
          { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
        ],
      },
    },
  },
  zip: {
    template: AutoMovieMotionHumanHandling.fasten,
    descriptor: {
      name: "zip",
      family: "fasten",
      // Once the slider is drawn, the hands may leave for anything.
      interrupts: {
        any: [
          { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
        ],
      },
    },
  },
};
