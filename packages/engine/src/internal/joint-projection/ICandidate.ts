import type {
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IScore } from "./IScore";

/*
 * One admitted candidate of a projection.
 */
export interface ICandidate extends IScore {
  /**
   * The admitted joint.
   */
  joint: IAutoMovieJointPose;

  /**
   * Its unnormalized composition.
   */
  quaternion: IAutoMovieQuaternion;

  /**
   * Squared clinical distance from the query reference.
   */
  distance: number;
}
