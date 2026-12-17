import type {
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One arm's fixed geometry on the quiet stance, world metres.
 */
export interface IArm {
  /**
   * The shoulder joint.
   */
  shoulder: IAutoMovieVector3;

  /**
   * The upper arm's length, shoulder to elbow.
   */
  upper: number;

  /**
   * The forearm's length, elbow to wrist.
   */
  lower: number;

  /**
   * The arm side's outward direction.
   */
  outward: IAutoMovieVector3;

  /**
   * The relaxed palm's place in the hand.
   */
  palm: IAutoMovieMotionHumanHand.IFrame;

  /**
   * The upper arm's measured radius, where the other palm lies.
   */
  radius: number;

  /**
   * The forearm colliders' farthest reach from the forearm's axis
   * (`limbRadius`), which another forearm must clear at any twist.
   */
  forearm: number;
}
