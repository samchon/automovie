import type {
  AutoMovieHumanSide,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A holding hand's goal.
 */
export interface IWalkPoleFrameGoal {
  /**
   * The hand.
   */
  side: AutoMovieHumanSide;

  /**
   * The wrist, world metres.
   */
  wrist: IAutoMovieVector3;

  /**
   * The hand's world rotation.
   */
  rotation: IAutoMovieQuaternion;

  /**
   * The grip, world metres.
   */
  grip: IAutoMovieVector3;
}
