/**
 * A part turned or slid by a line that keeps its length while it is drawn, as a
 * bow's limb is by its string and a hoist's hook by its rope.
 *
 * An end of the line, or a guide or round body that it passes, stands on a part
 * this joint moves, and another on a part the leader moves. The rest stands
 * still beside them. So a hook that hangs from two parts of a rope moves half as far as the
 * rope is taken in. The leader states its range. The published table is fine
 * enough that the line's length stays within its own radius between the rows.
 */
export interface IAutoMovieModelCouplingLine {
  /** Discriminator. */
  type: "line";

  /** The id of the joint that draws the line. */
  id: string;

  /** The id of the model's line. */
  line: string;

  /** Whether a state may name this joint instead of its leader. */
  reversible?: boolean;
}
