import type {
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryResectionScore,
} from "../..";

/** Another converged pose that meets the policy of a resection. */
export interface IAutoMovieRecoveryResectionAlternative {
  /** World-to-camera pose in the existing map gauge. */
  pose: IAutoMovieRecoveryMapPose;

  /** What it explains of the whole population. */
  score: IAutoMovieRecoveryResectionScore;
}
