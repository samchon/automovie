import type {
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/**
 * The nearest admitted clinical joint of one bone for a bone-local rotation,
 * as a prepared joint projection
 * (`AutoMovieEngineMotionJointProjection.prepare`) reads it.
 */
export interface IAutoMovieEngineMotionJointProjectionReader {
  /**
   * @param rotation The bone-local articulation rotation.
   * @returns The admitted joint, clinical degrees.
   */
  (rotation: IAutoMovieQuaternion): IAutoMovieJointPose;
}
