import type {
  IAutoMovieRigidTransform,
  IAutoMovieStagingVelocity,
} from "@automovie/interface";

/** A frame that moves, in the axes of another one. */
export interface IMoving {
  /** Its place and attitude. */
  readonly at: IAutoMovieRigidTransform;

  /** Metres and degrees per second, in the same axes. */
  readonly velocity: Required<IAutoMovieStagingVelocity>;
}
