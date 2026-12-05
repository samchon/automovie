import type { AutoMovieHumanNativeScaleProfile } from "../../../generation/AutoMovieHumanNativeScaleProfile";
import type { AutoMovieVector2Tuple } from "@automovie/interface";


/**
 * One ratio at every station.
 *
 * @param value Positive depth and breadth ratios.
 *
 * @evidence contracts/development/implementation.md#principled-implementation A constant has zero derivatives everywhere and no break.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure Returns the same callable shape as a profile, so a handoff composes either.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Refuses a nonpositive ratio.
 * @evidence contracts/development/common.md#meaningful-documentation States the zero jet and the empty break list.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant work per read.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A constant shares no preparation.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Retains one copied pair.
 */
export function humanNativeScaleProfileConstant(value: AutoMovieVector2Tuple): AutoMovieHumanNativeScaleProfile.IScale {
  if (!value.every((x: number): boolean => x > 0))
    throw new Error("constant scale needs positive ratios");
  const fixed: AutoMovieVector2Tuple = [value[0], value[1]];
  const breaks: number[] = [];
  return Object.assign((): AutoMovieVector2Tuple => [fixed[0], fixed[1]], {
    jet: (): AutoMovieHumanNativeScaleProfile.IJet => ({
      value: [fixed[0], fixed[1]],
      first: [0, 0],
      second: [0, 0],
    }),
    breaks,
    constant: fixed,
  });
}
