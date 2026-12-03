import type {
  IAutoMoviePrepareJointRotationProjection,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/**
 * The nearest admitted clinical joint for a bone-local rotation, paired with
 * that joint's raw composition, as a prepared projector's `withQuaternion`
 * reads it.
 */
export interface IAutoMovieEngineMotionJointProjectionPairReader {
  /**
   * @param rotation The bone-local articulation rotation.
   * @returns The admitted joint and its raw composed quaternion.
   */
  (
    rotation: IAutoMovieQuaternion,
  ): IAutoMoviePrepareJointRotationProjection.IProjection;
}
