import type { IAutoMovieOpeningClearance } from "./IAutoMovieOpeningClearance";

/**
 * A meeting judged only by boxes.
 *
 * The world box about all that the leaf sweeps, with the leaves that carry it, shares
 * at least one point with the box of the thing. The boxes can meet where the leaf
 * itself never passes, so it is a prompt to look.
 */
export interface IAutoMovieOpeningClearanceBounds
  extends IAutoMovieOpeningClearance.IBase {
  /** Selects the box comparison. */
  basis: "bounds";

  /** No contact travel is measured by boxes. */
  blockedAt: null;
}
