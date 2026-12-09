import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicRecentre,
} from "@automovie/interface";

import { computeHumanSectionCentreLine } from "../turn-law/computeHumanSectionCentreLine";

/**
 * Compute F1's loft centre-line shift by delegating to
 * `computeHumanSectionCentreLine`.
 */
export function humanF1PathLawCentreLine(
  family: IAutoMovieHumanConicLoft.IFamily,
  choice: "path" | "sections",
  scale?: number,
): IAutoMovieHumanConicRecentre.ILine {
  return computeHumanSectionCentreLine(family, choice, scale);
}
