import type { IAutoMovieRigCoordinate } from "./IAutoMovieRigCoordinate";
import type { IAutoMovieRigFactor } from "./IAutoMovieRigFactor";

/**
 * How unwelcome the values of one coordinate are to its body.
 *
 * It is a cost and no limit: of several answers that serve every wish equally,
 * the one with the least sum over all coordinates is taken. It is measured or
 * published for the body, and never set for an act.
 */
export interface IAutoMovieRigComfort {
  /**
   * The cost over the coordinate's value, linear between rows and constant
   * beyond them. 0 is wholly comfortable. The numbers of all coordinates of one
   * rig share one scale.
   *
   * @minItems 1
   */
  readonly rows: readonly IAutoMovieRigFactor[];

  /**
   * The cost at other values of another coordinate, such as a turn that is only
   * easy while a neighbour is bent. Each row holds the factor on the cost above.
   * Absent, no other coordinate matters.
   */
  readonly by?: readonly IAutoMovieRigComfort.IBy[];
}
export namespace IAutoMovieRigComfort {
  /** The influence of another coordinate. */
  export interface IBy {
    /** The other coordinate. */
    readonly coordinate: IAutoMovieRigCoordinate;

    /**
     * The factor over that coordinate's value.
     *
     * @minItems 1
     */
    readonly rows: readonly IAutoMovieRigFactor[];
  }
}
