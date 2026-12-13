import type { IAutoMovieHumanMouthPrior } from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_CROWN } from "../mouth-prior/HUMAN_MOUTH_PRIOR_CROWN";

/**
 * Height above a crown's neck of its proximal contacts, where the crown is
 * widest mesiodistally (`HUMAN_MOUTH_PRIOR_CROWN`, `humanToothCrownSections`).
 *
 * A crown's mesiodistal diameter is the greatest distance between the
 * contact points on its approximal surfaces (Moorrees), so space analysis
 * measures the arch through those points
 * (docs/sources/makehuman-oral-proxies.md).
 *
 * @param tooth The tooth's crown.
 * @returns The contacts' height above the neck, mm.
 */
export function humanMouthArchContact(
  tooth: IAutoMovieHumanMouthPrior.ITooth,
): number {
  return HUMAN_MOUTH_PRIOR_CROWN[tooth.kind].contact * tooth.height;
}
