import type { IAutoMovieMotionHumanGrasp } from "@automovie/interface";

/**
 * What a grip must hold before its cost counts: a measure and its upper bound,
 * in the caller's unit.
 */
export interface IRequired {
  /**
   * Largest accepted value of the measure.
   */
  bound: number;
  /**
   * The measure of a candidate's per-key errors, judgements and declared
   * bounds.
   */
  measure: (keys: readonly IAutoMovieMotionHumanGrasp.IKeyReading[]) => number;
}
