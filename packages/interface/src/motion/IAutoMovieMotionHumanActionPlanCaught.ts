import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";

/** A catch's offer: the caught object's path. */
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
