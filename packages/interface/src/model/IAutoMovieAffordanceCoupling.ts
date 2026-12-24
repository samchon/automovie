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
 * state names one input per coupled degree of freedom. Of several, the first counts
 * and each other one is an error.
 *
 * @template Id How a leader is named: the affordance id within a model, and a thing with
 *   its joint among the things of a place.
 */
export type IAutoMovieAffordanceCoupling<Id = string> =
  | IAutoMovieAffordanceCouplingRatio<Id>
  | IAutoMovieAffordanceCouplingTable<Id>
  | IAutoMovieAffordanceCoupling.ISum<Id>;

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
  export interface ISum<Id = string> {
    /** Discriminant of the sum. */
    type: "sum";

    /**
     * What each leader adds. At rest every term is zero.
     *
     * @minItems 1
     */
    terms: ITerm<Id>[];

    /** A sum has no single leader to derive. */
    reversible?: never;
  }

  /** What one leader gives: its travel times a ratio, or the reading of a table. */
  export type ITerm<Id = string> =
    & (
      | Omit<IAutoMovieAffordanceCouplingRatio<Id>, "reversible">
      | Omit<IAutoMovieAffordanceCouplingTable<Id>, "reversible">
    )
    & {
      /**
       * A second leader whose travel multiplies the term, such as the door of a lift that
       * opens the one of a landing while its car stands there, or a clutch that lets a gear
       * drive. Absent, none does.
       */
      times?: Id;
    };
}
