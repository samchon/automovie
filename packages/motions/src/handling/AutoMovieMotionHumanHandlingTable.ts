import type {
  IAutoMovieMotionHumanRegistration,
  IAutoMovieMotionHumanZip,
} from "@automovie/interface";

import { AutoMovieMotionHumanHandling } from "./AutoMovieMotionHumanHandling";

/**
 * The handling templates' rows: each template and what the grammar reads of it
 * before it prepares.
 */
export const AutoMovieMotionHumanHandlingTable: {
  zip: IAutoMovieMotionHumanRegistration<IAutoMovieMotionHumanZip>;
} = {
  zip: {
    template: AutoMovieMotionHumanHandling.zip,
    descriptor: {
      name: "zip",
      // Once the slider is drawn, the hands may leave for anything.
      interrupts: {
        any: [
          { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
        ],
      },
      reads: ["pouch"],
    },
  },
};
