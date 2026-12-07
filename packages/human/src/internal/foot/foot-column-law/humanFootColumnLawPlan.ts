import type { IAutoMovieHumanFootColumnLaw } from "@automovie/interface";

import { humanFootColumnLawFit } from "./humanFootColumnLawFit";

/**
 * A column's plan law from its knots.
 *
 * @param heights The knots' heights.
 * @param along The knots' places along the foot.
 * @param across The knots' places across the foot.
 */
export function humanFootColumnLawPlan(
  heights: readonly number[],
  along: readonly number[],
  across: readonly number[],
): IAutoMovieHumanFootColumnLaw.IPlan {
  return {
    along: humanFootColumnLawFit(heights, along),
    across: humanFootColumnLawFit(heights, across),
  };
}
