import type { IAutoMovieViewPart } from "@automovie/interface";

import { advanceHumanBreastMound } from "../../trunk-connections/breast-projection/advanceHumanBreastMound";

/** Delegate F1 breast mound axial advance to `advanceHumanBreastMound`. */
export function humanF1BreastProjectionAdvance(
  part: IAutoMovieViewPart,
  advance: number,
): IAutoMovieViewPart {
  return advanceHumanBreastMound(part, advance);
}
