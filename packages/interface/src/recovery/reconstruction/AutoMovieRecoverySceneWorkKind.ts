/**
 * Work of a scene run that its budget can limit in total.
 *
 * Each value names a count of `IAutoMovieRecoverySceneWork`.
 */
export type AutoMovieRecoverySceneWorkKind =
  | "cameraAttempts"
  | "resectionTrials"
  | "triangulations"
  | "jointFits";
