import type { IAutoMovieVector3 } from "@automovie/interface";

/** What another group lays on this one at one second, in level axes. */
export interface IMassBurden {
  /** Newtons. */
  readonly force: IAutoMovieVector3;

  /** Metres, or `null` at the centre of mass of this one. */
  readonly place: IAutoMovieVector3 | null;
}
