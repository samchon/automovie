import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import type { IAutoMovieBlendColumn } from "@automovie/interface";

import { bracketedBisection } from "../numeric-search/bracketedSearch/bracketedBisection";
import { constructionSplitBandMonotone } from "./constructionSplitBandMonotone";

export function largestConstructionSplitBand(
  column: IAutoMovieBlendColumn,
  from: number,
): number | null {
  if (constructionSplitBandMonotone(column, from)) return from;
  let hi: number = from;
  let lo: number = from / 2;
  while (!constructionSplitBandMonotone(column, lo)) {
    hi = lo;
    lo /= 2;
    if (lo <= 1e-9) return null;
  }
  return bracketedBisection(
    (band: number): boolean => constructionSplitBandMonotone(column, band),
    lo,
    hi,
    (hi - lo) * powBinary64(2, -39.5),
    "lower",
  );
}
