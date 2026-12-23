import type { IAutoMovieCoordinateReference } from "../term/IAutoMovieCoordinateReference";

/**
 * How much of their movement some coordinates had done in time when they met a target
 * with a stated speed, which nobody stated.
 *
 * It is the share of the way that is played. It follows from the speed, the distance and
 * the time of the movement. Where a base moves a coordinate, its curve states the share
 * and nothing is assumed.
 */
export interface IAutoMovieStagingAssumedShare {
  /** The variant. */
  readonly type: "share";

  /** The coordinates with this share. */
  readonly coordinates: readonly IAutoMovieCoordinateReference[];

  /** Ids of the bodies whose root link has it. */
  readonly roots: readonly string[];

  /** Share of the time of the whole movement, above 0 and at most 1. */
  readonly taken: number;
}
