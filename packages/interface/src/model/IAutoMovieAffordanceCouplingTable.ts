import type { IAutoMovieAffordanceCoupling } from "./IAutoMovieAffordanceCoupling";

/**
 * A follower whose travel is linearly interpolated from a table of leader
 * travel points.
 *
 * @template Id How a leader is named.
 */
export interface IAutoMovieAffordanceCouplingTable<Id = string> {
  /** Discriminant of the table coupling. */
  type: "table";

  /** The leader, by its affordance id within a model. */
  id: Id;

  /**
   * Travel points with `leader` strictly increasing over its whole range; each
   * value uses its articulation kind's travel unit.
   */
  table: IAutoMovieAffordanceCoupling.IPoint[];

  /** A table is not a ratio. */
  ratio?: never;

  /**
   * Permits the state to name this follower and invert the table; requires
   * strictly increasing or strictly decreasing outputs. Absent or `false`, only
   * the leader can be driven.
   */
  reversible?: boolean;
}
