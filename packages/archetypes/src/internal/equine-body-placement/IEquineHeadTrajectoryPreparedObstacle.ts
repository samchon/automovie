import type { IAutoMovieVector3 } from "@automovie/interface";

/** One current obstacle's signed separation from a moving capsule. */
export interface IEquineHeadTrajectoryPreparedObstacle {
  /** The obstacle's part id. */
  id: string;

  /**
   * The separation from a capsule, metres; negative where they overlap.
   * @param from The capsule axis's start.
   * @param to The capsule axis's end.
   * @param radius The capsule's radius.
   */
  gap(from: IAutoMovieVector3, to: IAutoMovieVector3, radius: number): number;
}
