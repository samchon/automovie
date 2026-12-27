import type { AutoMovieBodySide } from "@automovie/interface";

import type { AutoMovieMotionDance } from "../../templates/performance/music/AutoMovieMotionDance";

/** Where a foot is after so many footfalls. */
export function footAfter(
  steps: readonly AutoMovieMotionDance.IStep[],
  side: AutoMovieBodySide,
  count: number,
): AutoMovieMotionDance.IPlace {
  return steps.slice(0, count).filter((step) => step.side === side).at(-1)?.foot ??
    {};
}
