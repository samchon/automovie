import type {
  IAutoMovieGroundQueryPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One edge of a footprint ring: its nearest point to a position, and the
 * corner before it.
 */
export interface ISurfaceFootprintEdge {
  closest: (point: IAutoMovieGroundQueryPoint) => IAutoMovieVector3;
  current: IAutoMovieGroundQueryPoint;
  prior: IAutoMovieGroundQueryPoint;
}
