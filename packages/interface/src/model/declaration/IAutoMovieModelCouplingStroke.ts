import type { IAutoMovieRigCoordinate } from "../../rig/IAutoMovieRigCoordinate";

/**
 * A part that goes a stated way while its leader goes its whole travel, as a
 * revolver's cylinder turns one chamber while the hammer is cocked.
 *
 * The leader states its `travel`. The compiled model publishes a `sum` of the two.
 */
export interface IAutoMovieModelCouplingStroke {
  /** The variant. */
  readonly type: "stroke";

  /** Id among the couplings. */
  readonly id: string;

  /** The joint that leads. */
  readonly leader: IAutoMovieRigCoordinate;

  /** The joint that follows. */
  readonly follower: IAutoMovieRigCoordinate;

  /**
   * How far the follower goes meanwhile, in its kind's unit, negative against its
   * own direction. Its own whole `travel` when absent.
   */
  readonly travel?: number;

  /** As `IAutoMovieRigCouplingTable.holds`. */
  readonly holds?: true;
}
