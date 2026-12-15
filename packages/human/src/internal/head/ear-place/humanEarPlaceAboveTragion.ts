import type {
  AutoMovieHumanSex,
  IAutoMovieHumanEar,
} from "@automovie/interface";

import { HUMAN_EAR_PLACE_ABOVE_TRAGION_ON_LENGTH } from "./HUMAN_EAR_PLACE_ABOVE_TRAGION_ON_LENGTH";

/**
 * The ear's top above the tragion.
 *
 * @param ear The ear's measures.
 * @param sex The person's sex.
 * @returns Height of the auricle's top over the tragion, mm.
 */
export function humanEarPlaceAboveTragion(
  ear: IAutoMovieHumanEar,
  sex: AutoMovieHumanSex,
): number {
  const fit: IAboveTragionFit =
    HUMAN_EAR_PLACE_ABOVE_TRAGION_ON_LENGTH[sex === "female" ? 0 : 1];
  return fit.a + fit.b * ear.length;
}

interface IAboveTragionFit {
  readonly a: number;
  readonly b: number;
}
