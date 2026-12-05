import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * What a law asks of the hand: its attitude, the axis it leaves the turn
 * about free, and where the wrist goes for a candidate attitude.
 */
export interface IHumanArmReachRequest {
  /**
   * The posture the arm is fitted on; its own goal for the arm is replaced.
   */
  posture: IAutoMovieMotionHumanPosture;

  /**
   * The elbow's hint, world metres.
   */
  bend: IAutoMovieVector3;

  /**
   * The attitude the law asks, world.
   */
  requested: IAutoMovieQuaternion;

  /**
   * The world axis the law leaves the turn about free, unit or not.
   */
  axis: IAutoMovieVector3;

  /**
   * The wrist's place for a candidate attitude, world metres (a held prop's
   * offset turns with the hand).
   */
  wrist: (rotation: IAutoMovieQuaternion) => IAutoMovieVector3;
}
