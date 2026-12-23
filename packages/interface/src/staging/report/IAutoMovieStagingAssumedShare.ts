import type { IAutoMovieCoordinateReference } from "../term/IAutoMovieCoordinateReference";

/**
 * How much of their movement some coordinates had done in time when a stated speed was
 * asked of them, which nobody stated.
 *
 * The least share that each range admits is taken, which is the most lenient one: the
 * coordinate may then be at its fastest there. Where a base moves a coordinate, its
 * curve states the share and nothing is assumed.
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
