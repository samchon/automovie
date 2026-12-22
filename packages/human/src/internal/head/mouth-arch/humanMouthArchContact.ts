import type { IAutoMovieHumanMouthPrior } from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_CROWN } from "../mouth-prior/HUMAN_MOUTH_PRIOR_CROWN";

/**
 * Height above a crown's neck of its proximal contacts, where the crown is
 * widest mesiodistally (`HUMAN_MOUTH_PRIOR_CROWN`, `humanToothCrownSections`).
 *
 * A crown's mesiodistal width is the greatest distance between its mesial and
 * distal contact points, so the arch's length is measured through those points.
 *
 * @param tooth The tooth's crown.
 * @returns The contacts' height above the neck, mm.
 * @reference Rakhshan, Ghorbanyjavadpour and Ashoori 2022, Biomed Res Int
 *   2022:8381436, doi:10.1155/2022/8381436: the definition of the width.
 */
export function humanMouthArchContact(
  tooth: IAutoMovieHumanMouthPrior.ITooth,
): number {
  return HUMAN_MOUTH_PRIOR_CROWN[tooth.kind].contact * tooth.height;
}
