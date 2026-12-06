import type { IAutoMovieVector3 } from "@automovie/interface";

export interface IFeatureEdgeReader {
  convex: boolean;
  distance: (point: IAutoMovieVector3) => number;
}
