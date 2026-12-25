import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A frame in the world with its first and second rates, in metres, radians and seconds along the axes of the world. */
export interface IMovingFrame extends IAutoMovieRigidTransform {
  /** Velocity of its origin. */
  readonly velocity: IAutoMovieVector3;

  /** Its turning speed. */
  readonly turning: IAutoMovieVector3;

  /** Acceleration of its origin. */
  readonly acceleration: IAutoMovieVector3;

  /** Rate of its turning speed. */
  readonly turningRate: IAutoMovieVector3;
}
