import type { IAutoMovieVector3 } from "@automovie/interface";

/** The opening between two strips, its ends seen walking toward +X. */
export interface IWalkingPortal {
  left: IAutoMovieVector3;
  right: IAutoMovieVector3;
}
