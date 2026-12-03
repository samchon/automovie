import type { IAutoMovieOpeningClearance } from "./IAutoMovieOpeningClearance";

/**
 * A meeting judged only by boxes, for any other panel.
 *
 * The panel's solved world sweep envelope, the box
 * `AutoMovieEngineBuiltEnvironment.openingSweepEnvelope` gives, shares at
 * least one point with the piece's world box. The boxes can meet where the
 * leaf itself never passes, so the finding is a prompt to inspect.
 */
export interface IAutoMovieOpeningClearanceBounds
  extends IAutoMovieOpeningClearance.IBase {
  /** Selects the box comparison. */
  basis: "bounds";

  /** No contact travel is measured by boxes. */
  blockedAt: null;
}
