import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The other hand's pull on a worn carrier, read from the entry.
 */
export interface ICarrierDrawPull {
  /**
   * The pulling hand.
   */
  side: AutoMovieHumanSide;

  /**
   * Its contact part.
   */
  part: IAutoMovieMotionHumanContactWindow["part"];

  /**
   * Its limb.
   */
  limb: AutoMovieHumanLimb;

  /**
   * Its wrist at the start, world.
   */
  wrist: IAutoMovieRigidTransform;

  /**
   * Its elbow's hint.
   */
  bend: IAutoMovieVector3;

  /**
   * The bone the carrier hangs from, worn on again at the end.
   */
  bone: AutoMovieHumanoidBone;

  /**
   * The trunk's twist, degrees toward the performer's left.
   */
  turn: number;
}
