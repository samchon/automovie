/**
 * The `success: false` variant of `IAutoMovieProductionLipSyncJoin`: no join
 * was made.
 */
export interface IAutoMovieProductionLipSyncJoinNotRun {
  /** Lip-sync could not be joined. */
  success: false;

  /** Exact missing or ambiguous join fact. */
  reason:
    | "speaker-not-declared"
    | "speaker-actor-not-found"
    | "speaker-actor-ambiguous";
}
