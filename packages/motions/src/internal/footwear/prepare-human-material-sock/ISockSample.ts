import type { IAutoMovieVector3 } from "@automovie/interface";

/** The cloth's particles at one action second, in the passage frame. */
export interface ISockSample {
  /** The action second. */
  time: number;

  /** The particles' positions. */
  points: IAutoMovieVector3[];
}
