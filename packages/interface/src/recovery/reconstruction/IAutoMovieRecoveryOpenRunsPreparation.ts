import type { IAutoMovieRecoveryOpenContinuationEdge } from "../geometry/IAutoMovieRecoveryOpenContinuationEdge";

/** Callable preparation of ordinary open-run connectivity. */

export namespace IAutoMovieRecoveryOpenRunsPreparation {
  /**
   * Result of the operation: Select quadratic or ruled interpolation with a
   * positive recorded physical tolerance, then verify that every saved open arc
   * is accounted for in each adjacent interval.
   */
  export interface IResult {
    /** Ordinary links keyed by earlier saved station and open arc. */
    outgoing: Map<string, IAutoMovieRecoveryOpenContinuationEdge>;

    /** Ordinary links keyed by later saved station and open arc. */
    incoming: Map<string, IAutoMovieRecoveryOpenContinuationEdge>;

    /** Number of ordinary saved links admitted into both maps. */
    pairs: number;

    /** Total unresolved groups preserved across the verified adjacent intervals. */
    unsupportedGroups: number;

    /**
     * Unresolved group count restricted to groups with at least one saved open
     * arc.
     */
    unsupportedGroupsWithOpenArcs: number;
  }
}
