import type { IAutoMovieDirections } from "../term/IAutoMovieDirections";

/**
 * A direction between the two frames of a relation as a member of a tie, metres or degrees.
 *
 * A turn counts on beyond half a turn from the begin of the relation.
 */
export interface IAutoMovieStagingCouplingDirection {
  /** The variant. */
  readonly type: "direction";

  /** Id of the relation. */
  readonly relation: string;

  /** The direction. */
  readonly direction: keyof IAutoMovieDirections;
}
