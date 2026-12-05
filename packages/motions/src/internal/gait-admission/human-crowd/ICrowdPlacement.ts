import type { IAutoMovieVector3 } from "@automovie/interface";

/** The centre and shoulder envelope represented by a single steering agent. */
export interface ICrowdPlacement {
  at: IAutoMovieVector3;
  radius: number;
}
