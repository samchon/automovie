import type { IAutoMovieRigCoordinate } from "../../rig/IAutoMovieRigCoordinate";

/**
 * A part turned or slid by a line that keeps its length while it is drawn, as a
 * bow's limb is by its string and a hoist's hook by its rope.
 *
 * An end of the line, or a guide or round body that it passes, stands on a part
 * the follower moves, and another on a part the leader moves. The rest stands
 * still beside them. So a hook that hangs from two parts of a rope moves half as far as the
 * rope is taken in. The leader states its range. The published table is fine
 * enough that the line's length stays within its own radius between the rows.
 * Where the line may change its side of a round body between two rows, or an end
 * may come within the body, its length can jump. A warning names the first such rows.
 */
export interface IAutoMovieModelCouplingLine {
  /** The variant. */
  readonly type: "line";

  /** Id among the couplings. */
  readonly id: string;

  /** The joint that leads. */
  readonly leader: IAutoMovieRigCoordinate;

  /** The joint that follows. */
  readonly follower: IAutoMovieRigCoordinate;

  /** The id of the model's line. */
  readonly line: string;

  /** As `IAutoMovieRigCouplingTable.holds`. */
  readonly holds?: true;
}
