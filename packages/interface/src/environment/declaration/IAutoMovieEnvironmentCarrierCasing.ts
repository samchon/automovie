import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";

/**
 * Walls around the box of the cars, closed and open, wherever they run. The wall in
 * which doors stand lies where their stops put it and is left out behind them.
 */
export interface IAutoMovieEnvironmentCarrierCasing {
  /**
   * Least distance between the cars and a wall, metres.
   *
   * @minimum 0
   */
  clearance: number;

  /**
   * Thickness of the walls, metres.
   *
   * @exclusiveMinimum 0
   */
  wall: number;

  /** Sides without a wall, in the frame of the way; none when absent. */
  open?: readonly ("-x" | "+x" | "-y" | "+y")[];

  /** Its faces. */
  finish: IAutoMovieEnvironmentFinish;
}
