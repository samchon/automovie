import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelLaw } from "@automovie/interface";

import { EQUINE_BONE_BANDS } from "../quadruped-anatomy/EQUINE_BONE_BANDS";
import type { IQuadrupedProportionsLengths } from "../quadruped-anatomy/IQuadrupedProportionsLengths";
import type { IEquineIndices } from "./IEquineIndices";

/**
 * The bone over the withers height, from its index: the withers height is the
 * index times the bone's length.
 */
const BONE: IAutoMovieModelLaw<"index"> = {
  terms: [{ factor: 1, powers: { index: -1 } }],
};

/**
 * The bone lengths of an equid as fractions of the height at the withers, from
 * its withers-height indices (`EQUINE_INDICES`) by the compiler's law: the
 * humerus, the radius and the third metacarpal down the fore limb, the femur
 * and the tibia down the hind.
 *
 * The four slots the sheet does not measure (the fore digit, the hind cannon
 * with its tarsus, the hind digit and the trunk) hold their provisional
 * dimension's value (`EQUINE_BONE_BANDS`) only to fill the body's type; the
 * profile's `bones` dimensions replace them when the equid is built.
 *
 * @param index The equid's indices.
 * @returns The bone fractions, in `createHorse.LENGTHS`'s form.
 */
export function lengthsEquineIndices(
  index: IEquineIndices,
): Readonly<IQuadrupedProportionsLengths> {
  const bone = (value: number): number =>
    AutoMovieCoreModelCompiler.derive(BONE, { index: value });
  return {
    fore: [
      bone(index.humerus),
      bone(index.radius),
      bone(index.metacarpal),
      EQUINE_BONE_BANDS.foreDigit.minimum,
    ],
    hind: [
      bone(index.femur),
      bone(index.tibia),
      EQUINE_BONE_BANDS.hindCannon.minimum,
      EQUINE_BONE_BANDS.hindDigit.minimum,
    ],
    trunk: EQUINE_BONE_BANDS.trunkSpan.minimum,
  };
}
