/**
 * A part turned by a line that keeps its length while its other end is drawn, as
 * a bow's limb is by its string.
 *
 * One end of the line stands on a part this joint carries, the other on a part
 * the leader carries. The leader states its range. The published table is fine
 * enough that the line's length stays within its own radius between the rows.
 */
export interface IAutoMovieModelCouplingLine {
  /** Discriminator. */
  type: "line";

  /** The id of the sliding joint that draws the line. */
  id: string;

  /** The id of the model's line. */
  line: string;

  /** Whether a state may name this joint instead of its leader. */
  reversible?: boolean;
}
