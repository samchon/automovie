import type {
  IAutoMovieRecoveryCameraConsensus,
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
}
