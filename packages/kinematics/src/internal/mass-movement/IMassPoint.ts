import type { IAutoMovieVector3 } from "@automovie/interface";

/** Where a common mass is at one second and how fast it goes, in level axes. */
export interface IMassPoint {
  /** Metres. */
  readonly place: IAutoMovieVector3;

  /** Metres per second. */
  readonly rate: IAutoMovieVector3;
}
