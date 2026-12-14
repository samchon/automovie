import type { IPlantCandidate } from "./IPlantCandidate";
import type { IPlantFittedCandidate } from "./IPlantFittedCandidate";
import { comparePlantCandidate } from "./comparePlantCandidate";

/**
 * The candidate where it ranks before the best so far, else the best so far.
 */
export function betterPlant(
  best: IPlantCandidate,
  candidate: IPlantFittedCandidate,
): IPlantCandidate {
  return comparePlantCandidate(candidate, best) < 0 ? candidate : best;
}
