import type { IPlantCandidateScore } from "./IPlantCandidateScore";

/**
 * The source pair itself.
 */
export interface IPlantSourceCandidate extends IPlantCandidateScore {
  kind: "source";
}
