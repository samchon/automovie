import type { IAutoMovieMotionHumanRegistration } from "@automovie/interface";

import { AutoMovieMotionHumanGrapple } from "./AutoMovieMotionHumanGrapple";

/**
 * The grappling domain's table: each `AutoMovieMotionHumanGrapple` template
 * with its descriptor, the data the grammar reads before it prepares one.
 */
export const AutoMovieMotionHumanGrappleTable: readonly IAutoMovieMotionHumanRegistration<never>[] = [
  {
    template: AutoMovieMotionHumanGrapple.kuzushi,
    descriptor: {
      name: "kuzushi",
      // A broken base may be cut into anything once it is full, as a throw
      // cuts it.
      interrupts: {
        any: [{ window: { start: "broken", end: 1 }, kind: "inertialize", entry: 0 }],
      },
    },
  },
];
