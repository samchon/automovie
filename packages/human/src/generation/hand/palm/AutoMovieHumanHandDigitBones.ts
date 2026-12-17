import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandDigit,
  IAutoMovieHumanHandDigitBones,
  IAutoMovieHumanHandFinger,
  IAutoMovieHumanHandScales,
} from "@automovie/interface";

import { humanHandDigitBonesOnBones } from "../../../internal/digit/hand-digit-bones/humanHandDigitBonesOnBones";
import type { IHumanNailPlateParams } from "../../../internal/limbs/nails/IHumanNailPlateParams";

/**
 * A digit on its bones: its centre line from its legs, its sections as palmar
 * and dorsal halves on two side points, its tip and its first section clear of
 * the webs.
 */
export namespace AutoMovieHumanHandDigitBones {
  /**
   * A digit's line, sections, tip and first section on its legs. A finger's
   * sections follow the phalanx span law from its own root section (the
   * form's, scaled by the hand's across and through scales), the thumb's are
   * the form's read at the same share of the way from the root to the tip;
   * both carry the joint swellings, creases, pulp and nail of
   * `AutoMovieHumanDigitProfile`, each drawn as the four-guide ring
   * (`AutoMovieHumanDigitRing`); the line turns at each joint over the
   * elbow's rule, half a length of `softness` times the joint's radius; the
   * tip closes where its radius equals the length left to the apex
   * (`AutoMovieHumanDigitTipCap`).
   *
   * @param rootAt Length along the line of the digit's root, where the form's sections start; 0 for the thumb, whose line starts at its root.
   * @param joints Lengths of its joints along the line, proximal first.
   * @param across Transverse hand direction in the bones' frame. Its cross
   *   product with the distal direction points toward the palm. Omit it for
   *   the reference hand orientation.
   * @param nail Local plate proportions for this digit.
   */
  export function onBones(
    d: IAutoMovieHumanHandDigit,
    start: AutoMovieVector3Tuple,
    legs: IAutoMovieHumanHandDigitBones.OnBonesLegs,
    rootAt: number,
    joints: readonly number[],
    hand: IAutoMovieHumanHandScales,
    across?: AutoMovieVector3Tuple,
    nail?: IHumanNailPlateParams,
  ): IAutoMovieHumanHandFinger {
    return humanHandDigitBonesOnBones(
      d,
      start,
      legs,
      rootAt,
      joints,
      hand,
      across,
      nail,
    );
  }
}
