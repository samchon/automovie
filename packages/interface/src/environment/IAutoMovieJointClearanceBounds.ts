import type { IAutoMovieJointClearance } from "./IAutoMovieJointClearance";

/**
 * A meeting judged only by boxes.
 *
 * The world box about all that the leaf sweeps, with the leaves that carry it, touches
 * the box of the thing in plan and overlaps it in height. The boxes can meet where the
 * leaf itself never passes, so it is a prompt to look.
 */
export interface IAutoMovieJointClearanceBounds
  extends IAutoMovieJointClearance.IBase {
  /** Selects the box comparison. */
  basis: "bounds";

  /** No contact travel is measured by boxes. */
  blockedAt: null;
}
