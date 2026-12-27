import type { IAutoMovieRigCondition } from "./IAutoMovieRigCondition";
import type { IAutoMovieRigCoordinate } from "./IAutoMovieRigCoordinate";

/**
 * When a tie between coordinates binds, and which way.
 *
 * Its slack is the sum of a `sum`, and the follower less the value that it is given in
 * every other tie. While the tie is engaged the slack stays in the range of the `sum`, or
 * at 0. A tie that states none of the members here is always engaged, and both ways.
 *
 * @template Coordinate How a coordinate is named.
 */
export interface IAutoMovieRigCouplingTie<
  Coordinate = IAutoMovieRigCoordinate,
> {
  /**
   * What has to be met, all of it, for the tie to be engaged. At any other time it binds
   * nothing. Absent, it always is.
   *
   * @minItems 1
   */
  readonly while?: readonly IAutoMovieRigCondition<Coordinate>[];

  /**
   * States that the slack counts from the value which it has when the tie engages, so a
   * lock holds what it finds and a gear engages without a jump. Absent, it counts from 0.
   */
  readonly at?: "engaged";

  /**
   * States that what the slack has gained one way is never given back while the tie is
   * engaged. A `sum` keeps its bounds beside it. A table and a rod are open on the side
   * to which it goes, so a free wheel runs ahead of its chain. Absent, it goes both ways
   * within its bounds.
   */
  readonly oneWay?: IAutoMovieRigCouplingTie.IOneWay;
}
export namespace IAutoMovieRigCouplingTie {
  /** The one way in which the slack may change. */
  export interface IOneWay {
    /** Whether the slack may only become greater or only smaller. */
    readonly toward: "greater" | "smaller";

    /**
     * Distance between two places at which it is caught, in the unit of the slack.
     * Between them it goes back to the last one. Absent, it is caught everywhere.
     *
     * @exclusiveMinimum 0
     */
    readonly pitch?: number;
  }
}
