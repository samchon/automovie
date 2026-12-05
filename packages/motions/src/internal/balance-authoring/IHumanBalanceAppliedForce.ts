import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A force on the body and the point it acts at, world.
 */
export interface IHumanBalanceAppliedForce {
  force: IAutoMovieVector3;
  at: IAutoMovieVector3;
}
