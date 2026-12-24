import type { IAutoMovieRigCoordinate } from "./IAutoMovieRigCoordinate";

/** A coordinate that follows another one by a table, linear between its rows. */
export interface IAutoMovieRigCouplingTable {
  /** The variant. */
  readonly type: "table";

  /** Id among the couplings. */
  readonly id: string;

  /** The coordinate that is free. */
  readonly leader: IAutoMovieRigCoordinate;

  /** The coordinate that follows. */
  readonly follower: IAutoMovieRigCoordinate;

  /**
   * Values of both, the leader's strictly rising over its whole range.
   *
   * @minItems 2
   */
  readonly rows: readonly IAutoMovieRigCouplingTable.IRow[];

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
