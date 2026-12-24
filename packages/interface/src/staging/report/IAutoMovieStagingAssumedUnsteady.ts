import type { IAutoMovieQuantity } from "../term/IAutoMovieQuantity";

/**
 * A corrected pose that a small change of its target may turn into quite another one.
 *
 * The pose serves its wishes. The entry only tells an author who goes on editing that the
 * next answer may not be near this one. It is a warning and no proof: without an entry a
 * small change can turn the pose too. What is stated of the pose there leaves less open.
 */
export interface IAutoMovieStagingAssumedUnsteady {
  /** The variant. */
  readonly type: "unsteady";

  /** The second of the pose. */
  readonly second: number;

  /** How far the wish lies from where the movement had it before the correction. */
  readonly moved: IAutoMovieQuantity;

  /**
   * How firm the pose is: 1 where nothing had to be corrected, and 0 where this answer
   * ceases to exist. Below 0 the pose is not even the easiest one near itself. Below one
   * half it is reported.
   */
  readonly firm: number;
}
