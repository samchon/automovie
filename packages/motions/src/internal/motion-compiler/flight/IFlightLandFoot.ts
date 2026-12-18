import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A landing foot's flat placement on its plane, and how it first touched. */
export interface IFlightLandFoot extends IAutoMovieMotionHumanFoot.IPlacement {
  /** The plane's height, world metres. */
  readonly height: number;

  /** The touch on the ball with the heel raised. Absent for a level sole. */
  readonly touch?: {
    /** The ball's world contact, about which the heel lowers. */
    readonly contact: IAutoMovieVector3;

    /** The foot's world rotation at the touchdown. */
    readonly rotation: IAutoMovieQuaternion;

    /** The ball in the foot's frame. */
    readonly ball: IAutoMovieVector3;
  };
}
