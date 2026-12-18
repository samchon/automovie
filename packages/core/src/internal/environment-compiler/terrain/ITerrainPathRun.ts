import type {
  IAutoMoviePlanarPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A path's centre line with its turns. */
export interface ITerrainPathRun {
  /** Its points in world metres. */
  readonly points: readonly IAutoMovieVector3[];

  /** The unit direction over the plan of the leg from each point but the last. */
  readonly directions: readonly IAutoMoviePlanarPoint[];

  /** The length over the plan of each of those legs, metres. */
  readonly lengths: readonly number[];

  /**
   * The tangent of half the turn at each point, positive from `+X` toward `+Z`;
   * 0 at both ends and infinite where the path turns back on itself. Two parallel borders at a distance from the centre line meet
   * that many times the distance before and beyond the point.
   */
  readonly turns: readonly number[];
}
