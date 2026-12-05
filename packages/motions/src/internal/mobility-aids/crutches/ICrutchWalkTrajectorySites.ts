import type { IAutoMovieVector3 } from "@automovie/interface";

/** A crutch's declared points in its own frame. */
export interface ICrutchWalkTrajectorySites {
  grip: IAutoMovieVector3;
  tip: IAutoMovieVector3;
}
