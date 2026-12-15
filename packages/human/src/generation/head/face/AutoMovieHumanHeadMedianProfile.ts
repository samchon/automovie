import type { IAutoMovieHumanHeadLayout } from "@automovie/interface";

import { humanHeadMedianProfileProfileAt } from "../../../internal/head/head-median-profile/humanHeadMedianProfileProfileAt";

/**
 * The median front profile P as one curve: the vault's ellipse about the
 * glabella's height plus a natural spline of the landmarks' departures from
 * it, the forward place of the skin on the midsagittal plane at a height, from
 * the vertex to the menton (head frame, calibration millimetres). The landmarks
 * own its knots; the nose, lips and chin are windows over it.
 */
export namespace AutoMovieHumanHeadMedianProfile {
  /**
   * The midline profile's forward place at a height: the vault's ellipse plus
   * the landmarks' spline.
   */
  export function profileAt(
    plan: IAutoMovieHumanHeadLayout,
    y: number,
  ): number {
    return humanHeadMedianProfileProfileAt(plan, y);
  }
}
