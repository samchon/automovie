import type { IPlantCandidateScore } from "./IPlantCandidateScore";
import { PLANT_CONTINUITY_EPSILON } from "./PLANT_CONTINUITY_EPSILON";
import { plantResidualBucket } from "./plantResidualBucket";

/**
 * A reader of the original exact-pin stopping rule, evaluated from the current
 * best after each candidate.
 */
export function prepareCanFinish(
  continued: boolean,
): (best: IPlantCandidateScore) => boolean {
  return continued
    ? (best: IPlantCandidateScore): boolean =>
        plantResidualBucket(best.residual) === 0 &&
        best.continuity() <= PLANT_CONTINUITY_EPSILON
    : (best: IPlantCandidateScore): boolean =>
        plantResidualBucket(best.residual) === 0;
}
