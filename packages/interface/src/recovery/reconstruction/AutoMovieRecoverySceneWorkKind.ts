/**
 * Scene ledger category that one unit of incremental work is charged to.
 *
 * Each value names a counted field of `IAutoMovieRecoverySceneWork` that a
 * scene budget caps. Joint iteration attempts are capped by the product of the
 * joint-fit and per-fit iteration limits.
 */
export type AutoMovieRecoverySceneWorkKind =
  | "cameraAttempts"
  | "resectionTrials"
  | "triangulations"
  | "jointFits"
  | "linearWork"
  | "jointIterationAttempts";
