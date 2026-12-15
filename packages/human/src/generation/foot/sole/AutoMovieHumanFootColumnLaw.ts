import type { IAutoMovieHumanFootColumnLaw } from "@automovie/interface";

import { humanFootColumnLawFit } from "../../../internal/foot/foot-column-law/humanFootColumnLawFit";
import { humanFootColumnLawPlan } from "../../../internal/foot/foot-column-law/humanFootColumnLawPlan";

/**
 * A column region's plan place as a smooth law of its height: the ankle's
 * column, the malleoli's borders and the tendon rise nearly upright, their
 * place along and across the foot turning slowly with height.
 *
 * The region's knots are reference medians read one share of the stations at
 * a time, each with its own scatter of about a millimetre in plan. Carried
 * through the guide's interpolating spline, that scatter became the guide's
 * shape: on a climb of a few centimetres, steps of a millimetre back and forth
 * turned the guide into hooks and S bends, which the sections bounded by it
 * carried as ripples. The law is the least-squares quadratic of each plan
 * coordinate over the knots' heights, the lowest order that holds a column's
 * lean and its turn toward the malleolus; the guide then reads the region's
 * knots at their own heights on the law, so it keeps every knot and its
 * station, and its place is as smooth as the column.
 */
export namespace AutoMovieHumanFootColumnLaw {
  /**
   * A column's plan law from its knots.
   *
   * @param heights The knots' heights.
   * @param along The knots' places along the foot.
   * @param across The knots' places across the foot.
   */
  export function plan(
    heights: readonly number[],
    along: readonly number[],
    across: readonly number[],
  ): IAutoMovieHumanFootColumnLaw.IPlan {
    return humanFootColumnLawPlan(heights, along, across);
  }

  /**
   * The least-squares quadratic of values over heights, read at any height;
   * a line through two knots and a constant through one.
   *
   * @param heights The knots' heights.
   * @param values The knots' values at those heights.
   * @returns The law at a height.
   */
  export function fit(
    heights: readonly number[],
    values: readonly number[],
  ): IAutoMovieHumanFootColumnLaw.FitResult {
    return humanFootColumnLawFit(heights, values);
  }
}
