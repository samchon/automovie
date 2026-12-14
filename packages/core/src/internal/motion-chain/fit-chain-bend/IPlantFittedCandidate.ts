import type { IAutoMovieJointPose } from "@automovie/interface";

import type { IPlantCandidateScore } from "./IPlantCandidateScore";

/**
 * A clamped joint pair.
 */
export interface IPlantFittedCandidate extends IPlantCandidateScore {
  kind: "fitted";
  upper: IAutoMovieJointPose;
  lower: IAutoMovieJointPose;
}
