import type { IAutoMovieOpeningClearance } from "./IAutoMovieOpeningClearance";

/**
 * A meeting measured exactly over the leaf's own sweep.
 *
 * A revolute panel about a vertical world axis sweeps its leaf about the
 * hinge between the leaf's base and top, and a prismatic panel along a
 * horizontal world axis slides its leaf across the plan. The piece is its
 * rest extent through its staged transform, read in plan as the convex hull
 * of its eight corners over their vertical range. Touching counts as
 * meeting.
 *
 * @todo Waits for the engine's one joint family with couplings between
 *   coordinates. Then those joints replace this type, and a named state is a
 *   set of joint values.
 */
export interface IAutoMovieOpeningClearanceExact
  extends IAutoMovieOpeningClearance.IBase {
  /** Selects the exact sweep. */
  basis: "exact";

  /**
   * The travel nearest rest at which the leaf first meets the piece: radians
   * about the panel's axis for a revolute panel, metres along its unit axis
   * for a prismatic one, signed as the panel's travel is, and `0` when the
   * leaf already meets the piece at rest. When the leaf meets the piece in
   * both directions at the same distance from rest, the positive travel is
   * given.
   */
  blockedAt: number;
}
