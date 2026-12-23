import type { IAutoMovieCoordinateReference } from "../term/IAutoMovieCoordinateReference";

/**
 * The begin of movements that lead to a stated speed, which nobody stated.
 *
 * It decides how long they last and with it which speed they can have. Where a base
 * moves a coordinate, its curve states the begin and nothing is assumed.
 */
export interface IAutoMovieStagingAssumedStart {
  /** The variant. */
  readonly type: "start";

  /** The coordinates that began at this second. */
  readonly coordinates: readonly IAutoMovieCoordinateReference[];

  /** Ids of the bodies whose root link began at it. */
  readonly roots: readonly string[];

  /** The second at which they began. */
  readonly taken: number;
}
