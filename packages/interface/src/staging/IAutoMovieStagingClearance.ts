import type { AutoMovieStagingRank } from "./term/AutoMovieStagingRank";

/**
 * The distance that every pair of solids keeps unless something else is stated.
 *
 * A pair whose surfaces a relation joins may touch where it joins them. What a
 * certain pair does instead is an `IAutoMovieStagingMeeting`.
 */
export interface IAutoMovieStagingClearance {
  /**
   * Metres between two surfaces.
   *
   * @minimum 0
   */
  readonly margin: number;

  /**
   * Greatest error of the distance, metres. Absent, the staging's.
   *
   * @exclusiveMinimum 0
   */
  readonly tolerance?: number;

  /** Its rank. Absent, that of a clearance. */
  readonly rank?: AutoMovieStagingRank;
}
