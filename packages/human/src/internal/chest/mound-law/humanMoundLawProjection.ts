import type { AutoMovieHumanMoundLaw } from "../../../generation/AutoMovieHumanMoundLaw";
import { humanMoundLawSum } from "./humanMoundLawSum";
import { humanMoundLawVolume } from "./humanMoundLawVolume";

/**
 * The projection at which a base holds a volume, mm.
 *
 * @param target The volume, mm^3.
 * @param radii The base's radii, mm.
 *
 * @evidence contracts/development/implementation.md#principled-implementation The formula's volume rises with the projection from zero to two thirds of the radii's sum (its derivative is `(pi / 3) MP (2 S - 3 MP)`), so bisection on that interval has one answer.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One bracket and one loop.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A volume the base cannot hold at any projection in the formula's range is refused with the largest it can.
 * @evidence contracts/development/common.md#meaningful-documentation States units and the refusal.
 * @evidence contracts/development/implementation.md#efficient-algorithms `HALVINGS` evaluations.
 * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure solve coordinates no shared work.
 * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Owns nothing.
 */
export function humanMoundLawProjection(target: number, radii: AutoMovieHumanMoundLaw.IRadii): number {
  if (target <= 0) throw new Error("mound law: the volume must be positive");
  const total: number = humanMoundLawSum(radii);
  const most: number = humanMoundLawVolume({ radii, projection: (2 * total) / 3 });
  if (target > most) throw new Error("mound law: a volume of " + target + " mm^3 is more than this base holds, " + most + " mm^3");
  let [low, high]: [number, number] = [0, (2 * total) / 3];
  for (let k: number = 0; k < HALVINGS; ++k) {
    const middle: number = (low + high) / 2;
    if ((Math.PI / 3) * middle ** 2 * (total - middle) < target) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/**
 * Halvings of the projection's bracket: sixty take a bracket of a few hundred millimetres under one unit of a double.
 */
const HALVINGS: number = 60;
