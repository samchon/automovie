import type { AutoMovieStagingRank } from "./term/AutoMovieStagingRank";
import type { IAutoMovieBodySet } from "./term/IAutoMovieBodySet";

/** The distance that every pair of bodies keeps unless a relation joins it. */
export interface IAutoMovieStagingClearance {
  /**
   * Metres between two surfaces.
   *
   * @minimum 0
   */
  readonly margin: number;

  /**
   * Pairs that may meet. A pair whose surfaces a relation joins may touch where
   * it joins them and needs no entry.
   */
  readonly except: readonly IAutoMovieStagingClearance.IPair[];

  /** Its rank. Absent, that of a clearance. */
  readonly rank?: AutoMovieStagingRank;
}
export namespace IAutoMovieStagingClearance {
  /** Two groups of solids. */
  export interface IPair {
    /** One group. */
    readonly a: IAutoMovieBodySet;

    /** The other group. */
    readonly b: IAutoMovieBodySet;
  }
}
