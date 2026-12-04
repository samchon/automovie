import type { IAutoMovieHumanLegSectionProportion } from "@automovie/interface";

import { ROWS } from "./ROWS";

export function at(
  share: number,
): IAutoMovieHumanLegSectionProportion.IAtResult {
  const first: IAutoMovieHumanLegSectionProportion.IRow = ROWS[0]!;
  const last: IAutoMovieHumanLegSectionProportion.IRow =
    ROWS[ROWS.length - 1]!;
  if (share <= first.share)
    return { ratio: first.ratio, fullness: first.fullness };
  if (share >= last.share)
    return { ratio: last.ratio, fullness: last.fullness };
  let i: number = 0;
  while (ROWS[i + 1]!.share < share) i++;
  const a: IAutoMovieHumanLegSectionProportion.IRow = ROWS[i]!;
  const b: IAutoMovieHumanLegSectionProportion.IRow = ROWS[i + 1]!;
  const t: number = (share - a.share) / (b.share - a.share);
  return {
    ratio: a.ratio + t * (b.ratio - a.ratio),
    fullness: a.fullness + t * (b.fullness - a.fullness),
  };
}
