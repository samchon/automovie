import type {
  IAutoMovieMotionHumanObstacle,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * An obstacle low enough to meet the body.
 */
export interface IHumanObstacleSolid {
  /**
   * The share of a path at which the body, centred on it, first meets the
   * footprint, from its start and its run; null when it passes it.
   */
  enters: (
    from: IAutoMovieVector3,
    dx: number,
    dz: number,
  ) => number | null;

  /**
   * Why a path that enters it is blocked; null when it clears the body.
   */
  judged: (
    from: IAutoMovieVector3,
    dx: number,
    dz: number,
  ) => IAutoMovieMotionHumanObstacle.IBlock | null;
}
