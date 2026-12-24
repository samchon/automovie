import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** A speed and a turning speed, in the axes named by the field. */
export interface IAutoMovieStagingVelocity {
  /** Metres per second. Absent, nothing is asked of it. */
  readonly linear?: IAutoMovieVector3;

  /** Degrees per second about each axis. Absent, nothing is asked of it. */
  readonly angular?: IAutoMovieVector3;
}
