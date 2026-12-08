import type { IAutoMovieBodyMeasure } from "@automovie/interface";

/**
 * What the lift reads of a body.
 */
export interface IBody {
  /**
   * The hand's length and the thigh's radius, metres.
   */
  measure: Pick<IAutoMovieBodyMeasure, "hand" | "thighRadius">;
}
