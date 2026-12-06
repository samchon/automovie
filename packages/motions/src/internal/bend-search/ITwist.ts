import {
  AutoMovieEngineKinematicsJointRotation,
  AutoMovieEngineMotionDistalTwist,
} from "@automovie/engine";
import type { IAutoMovieJointPose } from "@automovie/interface";

/**
 * The forearm's distal twist.
 */
export interface ITwist {
  /**
   * The lower joint's rotation.
   */
  compose: AutoMovieEngineKinematicsJointRotation.IComposer;

  /**
   * The lower joint clamped to the rig.
   */
  clamp: (joint: IAutoMovieJointPose) => IAutoMovieJointPose;

  /**
   * The lower joint with the twist a hand rotation gives it.
   */
  solve: ReturnType<typeof AutoMovieEngineMotionDistalTwist.prepareSolve>;
}
