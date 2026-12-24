import type {
  IAutoMovieRecoveryCameraConsensus,
  IAutoMovieRecoveryCameraPairAlternative,
  IAutoMovieRecoveryCameraRelativePose,
} from "../..";
import type { IAutoMovieRecoveryCameraPairEstimate } from "./IAutoMovieRecoveryCameraPairEstimate";

/** All relative-pose qualification checks passed. */
export interface IAutoMovieRecoveryCameraPairEstimateAccepted
  extends IAutoMovieRecoveryCameraPairEstimate.IObservations {
  /** The observation qualifies the returned relative pose. */
  success: true;

  /** No qualification failures were recorded. */
  refusalReasons: [];

  /** Measured epipolar support and final qualification statistics. */
  consensus: IAutoMovieRecoveryCameraConsensus;

  /** Rotation and unit-baseline translation in the first camera's frame. */
  pose: IAutoMovieRecoveryCameraRelativePose;

  /**
   * Other motions that pass all checks too, best first. Two views of a plane can
   * leave one, which only a further view decides. The consensus describes
   * the motion that explained the pairs best.
   */
  alternatives: IAutoMovieRecoveryCameraPairAlternative[];
}
