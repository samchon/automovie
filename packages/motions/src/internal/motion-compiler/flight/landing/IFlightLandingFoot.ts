import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A landing foot's flat placement on its plane, and its forefoot touchdown. */
export interface IFlightLandingFoot extends IAutoMovieMotionHumanFoot.IPlacement {
  height: number;
  /**
   * The touchdown on the ball with the heel raised, when the foot does not
   * arrive flat: the ball's world contact, the foot's touchdown rotation and
   * the ball in the foot's frame, about which the heel lowers to the flat
   * placement.
   */
  touch?: {
    contact: IAutoMovieVector3;
    rotation: IAutoMovieQuaternion;
    ball: IAutoMovieVector3;
  };
}
