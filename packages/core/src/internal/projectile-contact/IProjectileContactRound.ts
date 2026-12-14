import type { IAutoMovieVector3 } from "@automovie/interface";

/** The fixed centre segment and radius of a supported convex round shape. */
export interface IProjectileContactRound {
  readonly a: IAutoMovieVector3;
  readonly b: IAutoMovieVector3;
  readonly radius: number;
}
