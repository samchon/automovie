import type { IAutoMovieOpeningClearance } from "./IAutoMovieOpeningClearance";

/**
 * A meeting judged only by boxes, for any other panel.
 *
 * The panel's solved world sweep envelope, the box
 * `AutoMovieCoreBuiltEnvironment.openingSweepEnvelope` gives, shares at
 * least one point with the piece's world box. The boxes can meet where the
 * leaf itself never passes, so the finding is a prompt to inspect.
 *
 * @todo Waits for the engine's one joint family with couplings between
 *   coordinates. Then those joints replace this type, and a named state is a
 *   set of joint values.
 */
export interface IAutoMovieOpeningClearanceBounds
  extends IAutoMovieOpeningClearance.IBase {
  /** Selects the box comparison. */
  basis: "bounds";

  /** No contact travel is measured by boxes. */
  blockedAt: null;
}
