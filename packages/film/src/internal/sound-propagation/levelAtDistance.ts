import type { IAutoMovieSoundPropagationProfile } from "@automovie/interface";

import { distanceGain } from "./distanceGain";

/**
 * Level of a sound at a distance by a declared law.
 *
 * @param reference The distance in metres at which the source has its own level,
 *   which has priority over that of the law.
 */
export function levelAtDistance(
  law: IAutoMovieSoundPropagationProfile["distanceGain"],
  metres: number,
  reference?: number,
): number {
  return law.kind === "inverse-distance-v1"
    ? distanceGain(metres, reference ?? law.referenceMeters)
    : 1 / (1 + law.coefficient * metres * metres);
}
