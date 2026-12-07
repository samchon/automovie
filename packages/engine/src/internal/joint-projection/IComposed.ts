import type {
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/*
 * One admitted joint with its composition and its error.
 */
export interface IComposed {
  /**
   * Exact clinical coordinates from this query.
   */
  joint: IAutoMovieJointPose;

  /**
   * Original joint composition, with its multiplication order unchanged.
   */
  quaternion: IAutoMovieQuaternion;

  /**
   * One minus the absolute normalized dot with the target.
   */
  error: number;
}
