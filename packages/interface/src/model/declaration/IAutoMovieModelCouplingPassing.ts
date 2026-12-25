import type { IAutoMovieRigCoordinate } from "../../rig/IAutoMovieRigCoordinate";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * A part that rests until a sliding one has passed it, as a zipper's lips open
 * behind the slider.
 *
 * Both joints state their ranges. The follower stays at rest until the leader's
 * point meets the plane, then goes evenly to its full travel.
 */
export interface IAutoMovieModelCouplingPassing {
  /** The variant. */
  readonly type: "passing";

  /** Id among the couplings. */
  readonly id: string;

  /** The joint that leads. */
  readonly leader: IAutoMovieRigCoordinate;

  /** The joint that follows. */
  readonly follower: IAutoMovieRigCoordinate;

  /** The point on a part the leader carries. */
  readonly point: IAutoMovieModelAnchor;

  /** The plane it passes, through this anchor at rest and square to its `+Y`. */
  readonly plane: IAutoMovieModelAnchor;

  /**
   * How far the leader goes from there until the follower has its full travel,
   * metres. A leader whose range ends sooner has it at that end.
   *
   * @exclusiveMinimum 0
   */
  readonly over: number;

  /** As `IAutoMovieRigCouplingTable.holds`. */
  readonly holds?: true;
}
