import type {
  IAutoMovieRigidTransform,
  IAutoMovieStagingVelocity,
} from "@automovie/interface";

/** Where a frame is and how it moves. */
export interface ILooseSitePlace {
  /** Place and attitude in the world. */
  readonly at: IAutoMovieRigidTransform;

  /** Velocity in world axes, metres per second and degrees per second. */
  readonly velocity: Required<IAutoMovieStagingVelocity>;
}
