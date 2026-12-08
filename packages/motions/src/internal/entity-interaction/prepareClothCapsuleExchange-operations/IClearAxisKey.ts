import type { IAutoMovieVector3 } from "@automovie/interface";

/** The translating root origin and rotation's bounded angle at a stored key. */
export interface IClearAxisKey {
  readonly origin: IAutoMovieVector3;
  readonly phase: number;
}
