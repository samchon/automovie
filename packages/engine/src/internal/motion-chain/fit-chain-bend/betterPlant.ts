import { comparePlantCandidate } from "./comparePlantCandidate";
import type { IPlantCandidate } from "./IPlantCandidate";
import type { IPlantFittedCandidate } from "./IPlantFittedCandidate";

/**
 * The candidate where it ranks before the best so far, else the best so far.
 */
export function betterPlant(
  best: IPlantCandidate,
  candidate: IPlantFittedCandidate,
): IPlantCandidate {
  return comparePlantCandidate(candidate, best) < 0 ? candidate : best;
}
