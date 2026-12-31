import type { IAutoMovieRigCoordinate } from "./IAutoMovieRigCoordinate";
import type { IAutoMovieRigCouplingTie } from "./IAutoMovieRigCouplingTie";

/**
 * A coordinate that follows another one by a table, linear between its rows.
 *
 * @template Coordinate How a coordinate is named.
 */
export interface IAutoMovieRigCouplingTable<
  Coordinate = IAutoMovieRigCoordinate,
> extends IAutoMovieRigCouplingTie<Coordinate> {
  /** The variant. */
  readonly type: "table";

  /** Id among the couplings. */
  readonly id: string;

  /** The coordinate that is free. */
  readonly leader: Coordinate;

  /** The coordinate that follows. */
  readonly follower: Coordinate;

  /**
   * Values of both, the leader's strictly rising over its whole range, or over one
   * round where `repeats` is stated.
   *
   * @minItems 2
   */
  readonly rows: readonly IAutoMovieRigCouplingTable.IRow[];

  /**
   * States that the rows are one round of a leader that goes on without end, both ways.
   * Each round adds the way of the follower between the first row and the last one, which
   * is 0 for a cam and one step for a belt. Absent, the follower stays beyond the outer
   * rows.
   */
  readonly repeats?: true;

  /**
   * Require the last follower value to equal the first in the follower's own unit.
   * This applies to a single traversal as well as each repeated round. Without it,
   * the end values may differ.
   */
  readonly closed?: true;

  /**
   * States that what pushes the follower does not move the leader, because the gear between
   * them bears it. Absent, it does. The places of both are the same either way.
   */
  readonly holds?: true;
}
export namespace IAutoMovieRigCouplingTable {
  /** One pair of values. */
  export interface IRow {
    /** Value of the leader. */
    readonly leader: number;

    /** Value of the follower. */
    readonly follower: number;
  }
}
