import type { IAutoMovieBodyMeasure } from "@automovie/interface";

/**
 * What the lean reads of a body: its leg's two lengths.
 */
export interface ILeg {
  /**
   * The thigh and shank lengths, metres.
   */
  measure: Pick<IAutoMovieBodyMeasure, "thigh" | "shank">;
}
