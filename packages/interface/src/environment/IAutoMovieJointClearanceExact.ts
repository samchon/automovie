import type { IAutoMovieJointClearance } from "./IAutoMovieJointClearance";

/**
 * A meeting measured exactly over the leaf's own sweep.
 *
 * A leaf that turns about a vertical world axis sweeps about its hinge between its
 * base and its top, and one that slides along a horizontal world axis crosses the
 * plan. The thing is its box at rest where it stands, read in plan as the convex hull
 * of its eight corners over their vertical range. Touching in plan counts as meeting.
 */
export interface IAutoMovieJointClearanceExact
  extends IAutoMovieJointClearance.IBase {
  /** Selects the exact sweep. */
  basis: "exact";

  /**
   * The value of the joint nearest rest at which the leaf first meets the thing, in the
   * unit of the joint: degrees for one that turns, metres for one that slides. It is
   * `0` when the leaf already meets the thing at rest. When the leaf meets it in both
   * directions at the same distance from rest, the positive value is given.
   */
  blockedAt: number;
}
