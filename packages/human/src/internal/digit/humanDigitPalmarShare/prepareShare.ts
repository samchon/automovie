import { AutoMovieEngineEnvelope } from "@automovie/engine";
import type { IAutoMovieHumanArmPrior } from "@automovie/interface";
import { AutoMovieHumanArmPrior } from "../../../generation/AutoMovieHumanArmPrior";

import { HANDOVER } from "./HANDOVER";

export function prepareShare(
  joints: readonly number[],
  length: number,
): (s: number) => number {
  const shares: IAutoMovieHumanArmPrior.IPalmar =
    AutoMovieHumanArmPrior.PRIOR.hand.palmar;
  const dip: number = joints[joints.length - 1]!;
  const pip: number = joints.length > 1 ? joints[joints.length - 2]! : dip;
  const reach: number = HANDOVER * (length - dip);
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
