import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";

/**
 * A catch's offer: the caught object's path.
 *
 * @todo Delete once every command returns
 *   `IAutoMovieMotionHumanPreparedPart`: it holds functions that run while the
 *   motion plays.
 */
export interface IAutoMovieMotionHumanActionPlanCaught {
  /** The family. */
  family: "catchObject";

  /**
   * The object's centre at a second of the action.
   *
   * @param seconds Seconds since the action's start.
   * @returns World metres.
   */
  object(seconds: number): IAutoMovieVector3;
}
