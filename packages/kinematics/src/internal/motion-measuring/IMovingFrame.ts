import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFrameSpread } from "./IFrameSpread";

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

  /** How far it can be from here at any second of a span around it. Absent, it was read at one second alone. */
  readonly spread?: IFrameSpread;
}
