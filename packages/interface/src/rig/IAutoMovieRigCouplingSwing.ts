import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieRigCoordinate } from "./IAutoMovieRigCoordinate";
import type { IAutoMovieRigCouplingTie } from "./IAutoMovieRigCouplingTie";

/**
 * A coordinate that follows how far a ball has swung away from one direction.
 *
 * It reads the angle between `from` and the direction to which the swing turns the axis of
 * the ball. The twist takes no part. So a base goes along with the raising of what hangs on
 * it, whichever way that is raised.
 */
export interface IAutoMovieRigCouplingSwing extends Omit<
  IAutoMovieRigCouplingTie,
  "oneWay"
> {
  /** The variant. */
  readonly type: "swing";

  /** Id among the couplings. */
  readonly id: string;

  /** Id of the joint that is the ball. */
  readonly ball: string;

  /** Unit direction in the frame of that joint from which the angle counts. */
  readonly from: IAutoMovieVector3;

  /** The coordinate that follows. It is none of the ball. */
  readonly follower: IAutoMovieRigCoordinate;

  /**
   * Values of the follower by the angle, linear between two rows and constant beyond them.
   *
   * At 0 and 180 degrees the angle has no direction in which it grows. The follower goes on
   * there without a corner only where the rows are flat.
   *
   * @minItems 2
   */
  readonly rows: readonly IAutoMovieRigCouplingSwing.IRow[];
}
export namespace IAutoMovieRigCouplingSwing {
  /** The follower at one angle. */
  export interface IRow {
    /**
     * Angle, degrees, strictly rising from row to row.
     *
     * @minimum 0
     * @maximum 180
     */
    readonly angle: number;

    /** Value of the follower. */
    readonly follower: number;
  }
}
