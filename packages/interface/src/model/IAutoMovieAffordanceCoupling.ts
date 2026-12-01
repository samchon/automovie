import type { IAutoMovieAffordanceCouplingRatio } from "./IAutoMovieAffordanceCouplingRatio";
import type { IAutoMovieAffordanceCouplingTable } from "./IAutoMovieAffordanceCouplingTable";

/**
 * How a follower's travel is set from its leader's: a ratio, or a table of
 * leader against follower travel. Each field uses its articulation kind's
 * travel unit.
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
  | IAutoMovieAffordanceCouplingTable;

/** Travel points of an affordance coupling. */
export namespace IAutoMovieAffordanceCoupling {
  /** One leader and follower travel point in their respective kind units. */
  export interface IPoint {
    /** Travel of the leader articulation, in its kind's unit. */
    leader: number;

    /** Travel of the follower articulation, in its kind's unit. */
    follower: number;
  }
}
