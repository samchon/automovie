import type { IAutoMovieBodyMeasure } from "@automovie/interface";

/**
 * What a pace's speed reads of a body.
 */
export interface IRunBody {
  /**
   * The hip height, metres.
   */
  measure: Pick<IAutoMovieBodyMeasure, "hipHeight">;
}
