import type { IAutoMoviePose } from "@automovie/interface";

/**
 * A pose the clearance reading reads (`clear`).
 */
export interface IReading {
  /**
   * The time, in seconds from the plan's start.
   */
  time: number;

  /**
   * The pose there.
   */
  pose: IAutoMoviePose;
}
