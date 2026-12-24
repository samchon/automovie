import type { IAutoMovieMotionHumanSword } from "@automovie/interface";

import type { ICutLine } from "./ICutLine";

/**
 * The eight lines of a cut, named by the side they come from as the performer sees them.
 * The hilts are authored form.
 */
export const CUT_LINES: Readonly<Record<IAutoMovieMotionHumanSword.Line, ICutLine>> = {
  above: { out: 0, up: 1, hilt: { out: 0.05, up: 0.55, forward: 0.3 } },
  aboveForehand: {
    out: Math.SQRT1_2,
    up: Math.SQRT1_2,
    hilt: { out: 0.2, up: 0.3, forward: 0.3 },
  },
  forehand: { out: 1, up: 0, hilt: { out: 0.4, up: 0, forward: 0.35 } },
  belowForehand: {
    out: Math.SQRT1_2,
    up: -Math.SQRT1_2,
    hilt: { out: 0.25, up: -0.5, forward: 0.25 },
  },
  below: { out: 0, up: -1, hilt: { out: 0.05, up: -0.65, forward: 0.3 } },
  belowBackhand: {
    out: -Math.SQRT1_2,
    up: -Math.SQRT1_2,
    hilt: { out: -0.5, up: -0.5, forward: 0.35 },
  },
  backhand: { out: -1, up: 0, hilt: { out: -0.55, up: 0, forward: 0.4 } },
  aboveBackhand: {
    out: -Math.SQRT1_2,
    up: Math.SQRT1_2,
    hilt: { out: -0.4, up: 0.35, forward: 0.35 },
  },
};
