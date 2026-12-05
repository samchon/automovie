import type { IAutoMovieHumanLegSectionProportion } from "@automovie/interface";

import { humanLegSectionProportionAt } from "./humanLegSectionProportionAt";

/**
 * The breadth and depth of a section of girth G at a share.
 *
 * @param girth The section's taut-tape girth, mm.
 * @param share Share of the ankle-to-crotch span.
 * @returns Breadth and depth, mm.
 */
export function humanLegSectionProportionBox(
  girth: number,
  share: number,
): IAutoMovieHumanLegSectionProportion.IBoxResult {
  const { ratio, fullness } = humanLegSectionProportionAt(share);
  const diagonal: number = Math.sqrt(ratio * ratio + 1);
  const depth: number =
    girth / (2 * (diagonal + fullness * (ratio + 1 - diagonal)));
  return { breadth: ratio * depth, depth };
}
