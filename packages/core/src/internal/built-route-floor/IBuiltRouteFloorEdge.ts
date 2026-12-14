import type { IAutoMovieVector3 } from "@automovie/interface";

/** A directed ring edge with its prepared closest-point reader. */
export interface IBuiltRouteFloorEdge {
  from: IAutoMovieVector3;
  to: IAutoMovieVector3;
  closest: (point: IAutoMovieVector3) => IAutoMovieVector3;
}
