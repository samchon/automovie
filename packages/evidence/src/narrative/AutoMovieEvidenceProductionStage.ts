/**
 * Selects a stage's Evidence state:
 * - `"disabled"`: draft or unused stage with claims disabled.
 * - `"evidence"`: active pass open to Evidence checks.
 * - `"complete"`: accepted pass completed; behaves identically to `"disabled"`
 *   so later passes do not re-trigger checks on this stage.
 *
 * Named narrative routes refuse `"evidence"` and `"complete"` on layers outside
 * the route.
 */
export type AutoMovieEvidenceProductionStage =
  | "disabled"
  | "evidence"
  | "complete";
