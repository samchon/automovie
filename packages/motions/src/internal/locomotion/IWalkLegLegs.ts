import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/**
 * What the leg's angles read of a body: its thigh's and shank's lengths.
 */
export interface IWalkLegLegs {
  /**
   * The body's measure.
   */
  measure: Pick<IAutoMovieMotionHumanBody["measure"], "thigh" | "shank">;
}
