import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** The lean of a frame about its forward axis. */
export interface ILean {
  /** Degrees over the seconds since the begin. */
  readonly curve: IAutoMovieStagedCurve;

  /** Its greatest error outside of what is told beside it, degrees. */
  readonly error: number;
}
