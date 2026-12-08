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
 *
 * @evidence contracts/common.md#principled-implementation Evaluates the sex-specific ANSUR affine regression on supplied ear length; transferring the public Cho protocol to that predictor remains the namespace's stated limitation.
 * @evidence contracts/common.md#clear-and-simple-design Reads one coefficient pair and returns one height for HeadLane without owning the head frame.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Applies no reference-fit offset, clamp or side-specific compensation.
 * @evidence contracts/common.md#meaningful-documentation Names the predictor, millimetres, population and unresolved protocol transfer.
 * @evidence contracts/performance.md#efficient-algorithms One fixed lookup, multiplication and addition use constant time and space.
 * @evidenceExclude contracts/performance.md#reuse-equivalent-work A scalar affine expression coordinates no cross-request or effectful work.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Borrows one module coefficient pair and returns a scalar without retaining the input ear.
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
