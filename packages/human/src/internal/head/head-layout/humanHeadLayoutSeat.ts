import type { IAutoMovieHumanHeadInputs } from "@automovie/interface";

/**
 * World height of the adopted posterior C7 point, mm. NeckConstruction
 * closes its generating ring's mean from this named-point constraint.
 *
 * @evidence contracts/common.md#principled-implementation Reads the public resolved cervicale height directly, instead of cancelling a derived neck-path ratio and then mistaking that value for a ring mean.
 * @evidence contracts/common.md#clear-and-simple-design One seat definition serves generation and standalone debug consumers.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Neither a person branch nor a mean-height clamp changes the named landmark.
 * @evidence contracts/common.md#meaningful-documentation Distinguishes the world named-point height from a nonplanar ring's mean.
 * @evidence contracts/performance.md#efficient-algorithms One scalar read without a chain or prior solve.
 * @evidence contracts/performance.md#reuse-equivalent-work No repeated solve or generated body is needed.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Returns one number and retains nothing.
 */
export function humanHeadLayoutSeat(inputs: IAutoMovieHumanHeadInputs): number {
  return inputs.neckBase.cervicaleHeight;
}
