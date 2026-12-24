import type { IAutoMovieAffordanceCouplingRatio } from "./IAutoMovieAffordanceCouplingRatio";
import type { IAutoMovieAffordanceCouplingTable } from "./IAutoMovieAffordanceCouplingTable";

/**
 * How a follower's travel is set from other joints' travel: a ratio or a table
 * over one leader, or a sum of such terms over several leaders. Each field uses
 * its articulation kind's travel unit.
 *
 * `id` names another articulation of the same model. `follows` and `rides`
 * chains are each acyclic, checked separately. Travels resolve before spatial
 * transforms. A `ratio` is any finite number, negative for a counter-turning
 * follower, and every travel it gives must lie in the follower's range. A
 * `table` lists points with `leader` strictly increasing over the leader's
 * range and `follower` within its own range, interpolated linearly; it need not
 * be monotone. With `reversible: true`, a state may name this follower instead;
 * the ratio must then be nonzero, or the table outputs strictly monotone. A
 * state names one input per coupled degree of freedom; redundant or conflicting
 * inputs are refused.
 */
export type IAutoMovieAffordanceCoupling =
  | IAutoMovieAffordanceCouplingRatio
  | IAutoMovieAffordanceCouplingTable
  | IAutoMovieAffordanceCoupling.ISum;

/** Travel points and sums of an affordance coupling. */
export namespace IAutoMovieAffordanceCoupling {
  /** One leader and follower travel point in their respective kind units. */
  export interface IPoint {
    /** Travel of the leader articulation, in its kind's unit. */
    leader: number;

    /** Travel of the follower articulation, in its kind's unit. */
    follower: number;
  }

  /**
   * A follower whose travel is the sum of what several leaders give it, such as the
   * cage of a differential between two wheels, or a tail surface that a pitch and a
   * yaw control move together.
   *
   * Its leaders may together ask for more than its own range. A state that does is
   * told, and one leader alone need not reach that far. Without a stated `travel`
   * its range is all that its leaders can give. No state can name it in place of its
   * leaders, since many of their travels give the same sum.
   */
  export interface ISum {
    /** Discriminant of the sum. */
    type: "sum";

    /**
     * What each leader adds. At rest every term is zero.
     *
     * @minItems 1
     */
    terms: ITerm[];

    /** A sum has no single leader to derive. */
    reversible?: never;
  }

  /** What one leader gives: its travel times a ratio, or the reading of a table. */
  export type ITerm =
    | Omit<IAutoMovieAffordanceCouplingRatio, "reversible">
    | Omit<IAutoMovieAffordanceCouplingTable, "reversible">;
}
