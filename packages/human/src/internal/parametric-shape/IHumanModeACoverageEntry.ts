/**
 * How the evaluator covers one master owner surface.
 */
export interface IHumanModeACoverageEntry {
  /** The owner's vertices in the master mesh. */
  vertices: number;

  /** Vertices the evaluator serves. */
  covered: number;

  /** Served-owner vertices excluded inside declared relief windows. */
  excluded: number;

  /** Whether the owner has a bake-time spec at all. */
  served: boolean;

  /** Why the owner is not served; present exactly when `served` is false. */
  reason?: "unmapped-owner";
}
