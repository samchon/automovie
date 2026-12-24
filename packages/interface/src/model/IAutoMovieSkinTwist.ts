import type { IAutoMovieRigCoordinate } from "../rig/IAutoMovieRigCoordinate";

/**
 * A turn that takes its part of the twist of a segment, so skin does not wring at one joint.
 *
 * Both twists are read about the axis of `follower` from the rest on. `inherited` is that of the
 * segment against `parent`, and `local` is that of `end` against the segment. The follower turns
 * by `inherited * (fraction - 1) + local * fraction`, and a missing link counts as no twist. So a
 * link that hangs on the segment near its start stays with `parent`, and one near its end turns
 * with `end`.
 *
 * With `end` as `null` and a fraction of `1 + weight` it is the roll constraint of VRM 1.0.
 */
export interface IAutoMovieSkinTwist {
  /**
   * The turn that takes the value. No coupling gives it one. A pose that states its value keeps
   * that.
   */
  readonly follower: IAutoMovieRigCoordinate;

  /** Id of the link whose twist is spread. */
  readonly segment: string;

  /** Id of the link against which the segment twists, or `null` when it keeps its own twist. */
  readonly parent: string | null;

  /** Id of the link at the far end whose twist the segment takes up, or `null` for none. */
  readonly end: string | null;

  /** Where the follower stands along the segment: 0 at its start, 1 at its end. */
  readonly fraction: number;

  /**
   * States that the segment itself already turns with its far end, as a forearm that carries the
   * turn of the hand. Its twist against `parent` then counts in `local` and not in `inherited`.
   * Absent, it does not.
   */
  readonly carriesEnd?: true;
}
