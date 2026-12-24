import type { IAutoMovieVector3 } from "@automovie/interface";

/** Motion of a mass and the force of all its contacts at one second, in level axes. */
export interface IMassTrace {
  /** Metres. */
  readonly place: IAutoMovieVector3;

  /** Metres per second. */
  readonly speed: IAutoMovieVector3;

  /** Newtons. */
  readonly force: IAutoMovieVector3;

  /** Change of the force, newtons per second. */
  readonly rate: IAutoMovieVector3;

  /** Where the whole load presses, metres. The place of the mass itself in a flight. */
  readonly point: IAutoMovieVector3;
}
