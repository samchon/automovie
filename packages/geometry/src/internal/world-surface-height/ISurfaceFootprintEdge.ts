import type {
  IAutoMovieGroundQueryPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One edge of a footprint ring: its two corners, its bounds in plan, and its
 * nearest point to a position.
 */
export interface ISurfaceFootprintEdge {
  closest: (point: IAutoMovieGroundQueryPoint) => IAutoMovieVector3;
  current: IAutoMovieGroundQueryPoint;
  prior: IAutoMovieGroundQueryPoint;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}
