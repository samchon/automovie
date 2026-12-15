import type { IAutoMovieCliCandidateRecord } from "./IAutoMovieCliCandidateRecord";

/** First-candidate rates for one production kind and commission. */
export interface IAutoMovieCliCandidateRate {
  /** The group's production kind. */
  production: IAutoMovieCliCandidateRecord.Production;

  /** The group's commissioned deliverable. */
  commission: IAutoMovieCliCandidateRecord.Commission;

  /** Number of records in the group. */
  records: number;

  /** Number of records with each derived outcome. */
  outcomes: Record<IAutoMovieCliCandidateRecord.Outcome, number>;

  /** Number of user requests of each class across the group. */
  requests: Record<IAutoMovieCliCandidateRecord.RequestType, number>;

  /**
   * Corrected first candidates divided by all decided candidates. Null until
   * one candidate is decided.
   */
  correctionRate: number | null;

  /** Seconds from intake to presentation, summed over presented candidates. */
  elapsedSeconds: number;

  /** Recorded cost totals by unit over presented candidates. */
  cost: Record<string, number>;

  /** Number of presented candidates without a recorded cost. */
  unpricedCandidates: number;
}
