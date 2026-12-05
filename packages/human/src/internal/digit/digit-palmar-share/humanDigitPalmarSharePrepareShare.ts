import { AutoMovieEngineEnvelope } from "@automovie/engine";
import type { IAutoMovieHumanArmPrior } from "@automovie/interface";
import { HUMAN_ARM_PRIOR_PRIOR } from "../../arm/arm-prior/HUMAN_ARM_PRIOR_PRIOR";
import { HUMAN_DIGIT_PALMAR_SHARE_HANDOVER } from "./HUMAN_DIGIT_PALMAR_SHARE_HANDOVER";


/**
 * The share `r` of palmar depth over dorsal depth at a length along the digit.
 *
 * @param joints The digit's interphalangeal joints along its line, mm.
 * @param length Arc length of the digit's apex, mm.
 * @returns The share at an arc length along the digit, in millimetres.
 */
export function humanDigitPalmarSharePrepareShare(
  joints: readonly number[],
  length: number,
): (s: number) => number {
  const shares: IAutoMovieHumanArmPrior.IPalmar =
    HUMAN_ARM_PRIOR_PRIOR.hand.palmar;
  const dip: number = joints[joints.length - 1]!;
  const pip: number = joints.length > 1 ? joints[joints.length - 2]! : dip;
  const reach: number = HUMAN_DIGIT_PALMAR_SHARE_HANDOVER * (length - dip);
  const smooth = AutoMovieEngineEnvelope.prepareSmooth();
  return (s: number): number => {
    const shaft: number =
      shares.proximal +
      (shares.middle - shares.proximal) *
        smooth((s - pip + reach) / (2 * reach));
    if (s <= dip) return shaft;

    // Over the distal phalanx: up to the nail bed's middle, down to the tip.
    const u: number = (s - dip) / (length - dip);
    return u <= shares.nailAt
      ? shares.middle +
          (shares.nail - shares.middle) * smooth(u / shares.nailAt)
      : shares.nail +
          (shares.tip - shares.nail) *
            smooth((u - shares.nailAt) / (1 - shares.nailAt));
  };
}
