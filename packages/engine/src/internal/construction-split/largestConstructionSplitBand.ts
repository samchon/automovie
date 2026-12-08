import type { IAutoMovieBlendColumn } from "@automovie/interface";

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
  for (let step: number = 0; step < 40; ++step) {
    const mid: number = (lo + hi) / 2;
    if (constructionSplitBandMonotone(column, mid)) lo = mid;
    else hi = mid;
  }
  return lo;
}
