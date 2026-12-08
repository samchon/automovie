import type { AutoMovieHumanMoundLaw } from "../../../generation/AutoMovieHumanMoundLaw";
import { humanMoundLawSum } from "./humanMoundLawSum";

/**
 * A mound's volume, mm^3, by Qiao's formula.
 *
 * @param mound The base's radii and the projection, mm.
 *
 * @evidence contracts/development/implementation.md#principled-implementation Qiao, Zhou and Ling 1997 as printed in Kayar et al. 2011 (read in full). Premise: the projection does not exceed two thirds of the radii's sum, past which the formula's volume falls as the projection rises.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One expression.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Nonpositive lengths and a projection past the formula's rising range are refused.
 * @evidence contracts/development/common.md#meaningful-documentation States the units and the formula's range.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant work.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure reading coordinates no shared work.
 * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Owns nothing.
 */
export function humanMoundLawVolume(mound: AutoMovieHumanMoundLaw.IMound): number {
  const total: number = humanMoundLawSum(mound.radii);
  for (const x of [mound.radii.medial, mound.radii.lateral, mound.radii.inferior, mound.projection])
    if (x <= 0) throw new Error("mound law: every radius and the projection must be positive");
  if (mound.projection > (2 * total) / 3) throw new Error("mound law: a projection past two thirds of the radii's sum is outside the volume formula's range");
  return (Math.PI / 3) * mound.projection ** 2 * (total - mound.projection);
}
