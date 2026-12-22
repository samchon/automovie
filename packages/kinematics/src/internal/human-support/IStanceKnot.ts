import type { IAutoMovieVector3 } from "@automovie/interface";

/** A station of the mass centre between supports. */
export interface IStanceKnot {
  second: number;

  /** Whether the body rests there. */
  stop: boolean;

  /** The mass centre in the world. */
  centre: IAutoMovieVector3;

  /** The way from the hips to the mass centre in the posture there, in the world's axes. */
  offset: IAutoMovieVector3;
}
