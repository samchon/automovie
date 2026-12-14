import type { IAutoMovieVector3 } from "@automovie/interface";

/** A vertical launch at the stated speed, up or down. */
export interface IBallisticMuzzle {
  /** Signed speed along up, in m/s. */
  v: number;

  /** The squared speed. */
  v2: number;

  /** The launch velocity. */
  velocity: IAutoMovieVector3;
}
