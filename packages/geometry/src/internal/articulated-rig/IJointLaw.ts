import type { IAutoMovieRigCouplingTable } from "@automovie/interface";

/**
 * How a pose sets one joint from others: by a coupling of a rig that always binds, read from
 * the joint that follows.
 *
 * @template Id How a joint is named: by its id within a model, and by its thing with it
 *   among the things of a place.
 */
export interface IJointLaw<Id = string> {
  /** The joint that follows. */
  readonly id: Id;

  /** Whether a state may name it in place of its only leader. */
  readonly reversible: boolean;

  /** What each leader gives it, which it sums. */
  readonly terms: readonly IJointLaw.ITerm<Id>[];
}
export namespace IJointLaw {
  /** What one leader gives: its travel times a ratio, or the reading of a table. */
  export type ITerm<Id = string> = (IRatio | ITable) & {
    /** The leader. */
    readonly id: Id;

    /** A second leader whose travel multiplies the term. Absent, none does. */
    readonly times?: Id;
  };

  /** A constant multiple. */
  export interface IRatio {
    readonly type: "ratio";
    readonly ratio: number;
  }

  /** Values over the leader, linear between the rows. */
  export interface ITable {
    readonly type: "table";
    readonly table: readonly IRow[];
    /** A published rig table holds its ends on forward reads beyond the outer rows. */
    readonly stay?: true;
  }

  /** Places of both joints. */
  export type IRow = IAutoMovieRigCouplingTable.IRow;
}
