import type { IAutoMovieHumanConicLoft } from "@automovie/interface";

import { retractHumanSectionExtremes } from "../section-offset/retractHumanSectionExtremes";
import { HUMAN_F1_DRAWN_SHARE } from "./HUMAN_F1_DRAWN_SHARE";

/** Retract F1 cutter section extremes via `retractHumanSectionExtremes`. */
export function humanF1DrawnIn(
  family: IAutoMovieHumanConicLoft.IFamily,
  mm: number,
  maxLeadShare: number = HUMAN_F1_DRAWN_SHARE,
): IAutoMovieHumanConicLoft.IFamily {
  return retractHumanSectionExtremes(family, mm, maxLeadShare);
}
