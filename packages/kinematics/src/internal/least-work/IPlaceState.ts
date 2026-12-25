import type {
  IAutoMovieRigidTransform,
  IAutoMovieStagingVelocity,
} from "@automovie/interface";

/** A place and an attitude with their velocity, all in the axes of one frame. */
export interface IPlaceState {
  /** Metres, and the unit quaternion into those axes. */
  readonly at: IAutoMovieRigidTransform;

  /** Metres and degrees per second. */
  readonly velocity: Required<IAutoMovieStagingVelocity>;
}
