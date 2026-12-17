import type { IAutoMovieHumanLegSectionProportion } from "@automovie/interface";

import { HUMAN_LEG_SECTION_PROPORTION_ROWS } from "./HUMAN_LEG_SECTION_PROPORTION_ROWS";

/**
 * The ratio and fullness at a share, linear between the rows and held
 * beyond the ends.
 *
 * @param share Share of the ankle-to-crotch span, 0 to 1.
 */
export function humanLegSectionProportionAt(
  share: number,
): IAutoMovieHumanLegSectionProportion.IAtResult {
  const first: IAutoMovieHumanLegSectionProportion.IRow = HUMAN_LEG_SECTION_PROPORTION_ROWS[0]!;
  const last: IAutoMovieHumanLegSectionProportion.IRow =
    HUMAN_LEG_SECTION_PROPORTION_ROWS[HUMAN_LEG_SECTION_PROPORTION_ROWS.length -
      1]!;
  if (share <= first.share)
    return { ratio: first.ratio, fullness: first.fullness };
  if (share >= last.share)
    return { ratio: last.ratio, fullness: last.fullness };
  let i: number = 0;
  while (HUMAN_LEG_SECTION_PROPORTION_ROWS[i + 1]!.share < share) i++;
  const a: IAutoMovieHumanLegSectionProportion.IRow = HUMAN_LEG_SECTION_PROPORTION_ROWS[i]!;
  const b: IAutoMovieHumanLegSectionProportion.IRow = HUMAN_LEG_SECTION_PROPORTION_ROWS[i +
    1]!;
  const t: number = (share - a.share) / (b.share - a.share);
  return {
    ratio: a.ratio + t * (b.ratio - a.ratio),
    fullness: a.fullness + t * (b.fullness - a.fullness),
  };
}
