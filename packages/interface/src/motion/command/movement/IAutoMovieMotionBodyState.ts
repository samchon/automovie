import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";

/** A point body's position and velocity at one instant. */
export interface IAutoMovieMotionBodyState {
  /** Metres. */
  readonly position: IAutoMovieVector3;

  /** Metres per second. */
  readonly velocity: IAutoMovieVector3;
}
