import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A map of the numbers of a root's curves. A place `p` becomes `origin` plus the turned
 * `p - from`, turned over for a mirror, and an attitude stands between `left` and `right`.
 *
 * Both are linear in the numbers, so a cubic stays a cubic.
 */
export interface IRootMap {
  /** -1 for a mirror. */
  readonly hand: 1 | -1;

  /** Turn before an attitude and of a place. */
  readonly left: IAutoMovieQuaternion;

  /** Turn behind an attitude. */
  readonly right: IAutoMovieQuaternion;

  /** What is taken from a place first, metres. */
  readonly from: IAutoMovieVector3;

  /** What is added to it last, metres. */
  readonly origin: IAutoMovieVector3;
}
