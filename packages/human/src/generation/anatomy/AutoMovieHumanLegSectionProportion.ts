import type { IAutoMovieHumanLegSectionProportion } from "@automovie/interface";

import { HUMAN_LEG_SECTION_PROPORTION_ROWS } from "../../internal/root-attachment/leg-section-proportion/HUMAN_LEG_SECTION_PROPORTION_ROWS";
import { humanLegSectionProportionAt } from "../../internal/root-attachment/leg-section-proportion/humanLegSectionProportionAt";
import { humanLegSectionProportionBox } from "../../internal/root-attachment/leg-section-proportion/humanLegSectionProportionBox";

/**
 * The leg section's breadth over depth and its fullness in its box along the
 * leg, from the ankle (share 0) to the crotch (share 1): the width-to-depth
 * law for the leg's tape sites, which publish a girth and no breadth or depth
 * (the thigh's depth aside, `AutoMovieHumanLegSites.thighDepth`).
 *
 * Estimated from the private reference set; no published source found. The
 * reading `test_human_estimate_leg_sections` aggregates eight legs (both legs
 * of f1, f2, m1 and m2) on their horizontal sections at each twentieth of the
 * span between the reference curves' ankle and crotch cuts: the section's
 * breadth over depth and its girth's place in its box range, 0 the rhombus
 * `2 sqrt(W^2 + D^2)` and 1 the box `2 (W + D)` ({@link ROWS}, means; the
 * SDs run 0.009 to 0.043 for the ratio and 0.002 to 0.028 for the fullness).
 * With a girth G, the box's breadth W and depth D follow from the ratio
 * `r = W / D` and the fullness `f`: `G = 2 D (sqrt(r^2 + 1) + f (r + 1 -
 * sqrt(r^2 + 1)))`.
 *
 * Limits: four people; the sections are horizontal, standing for the
 * section normal to the near-vertical leg; the replacement stays open.
 */
export namespace AutoMovieHumanLegSectionProportion {
  /** The rows, ankle to crotch. */
  export const ROWS = HUMAN_LEG_SECTION_PROPORTION_ROWS;

  /**
   * The ratio and fullness at a share, linear between the rows and held
   * beyond the ends.
   *
   * @param share Share of the ankle-to-crotch span, 0 to 1.
   */
  export function at(
    share: number,
  ): IAutoMovieHumanLegSectionProportion.IAtResult {
    return humanLegSectionProportionAt(share);
  }

  /**
   * The breadth and depth of a section of girth G at a share.
   *
   * @param girth The section's taut-tape girth, mm.
   * @param share Share of the ankle-to-crotch span.
   * @returns Breadth and depth, mm.
   */
  export function box(
    girth: number,
    share: number,
  ): IAutoMovieHumanLegSectionProportion.IBoxResult {
    return humanLegSectionProportionBox(girth, share);
  }
}
