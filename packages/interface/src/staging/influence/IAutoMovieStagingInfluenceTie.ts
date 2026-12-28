import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";
import type { IAutoMovieStagingScalar } from "../term/IAutoMovieStagingScalar";

/**
 * A pull between two frames that acts only while they are farther apart than a
 * length, and never pushes.
 *
 * It pulls both bodies with equal and opposite forces along the straight way
 * between them, or along the way over the frames that it runs over.
 */
export interface IAutoMovieStagingInfluenceTie {
  /** The variant. */
  readonly type: "tie";

  /** One end. */
  readonly a: IAutoMovieFrameReference;

  /** The other end. */
  readonly b: IAutoMovieFrameReference;

  /**
   * Frames that it runs over from `a` to `b` without friction, each pressed by
   * the change of direction there. Absent, none.
   */
  readonly over?: readonly IAutoMovieFrameReference[];

  /** Metres at which it begins to pull, which may change as it is wound in. */
  readonly length: IAutoMovieStagingScalar;

  /**
   * Newtons for each unit of strain beyond that length. `null` cannot be
   * stretched: the way is then never longer than `length`.
   *
   * @exclusiveMinimum 0
   */
  readonly stretch: IAutoMovieStagingNumber | null;

  /**
   * Newtons for each unit of strain per second, while it pulls. Absent, none.
   *
   * @minimum 0
   */
  readonly damping?: IAutoMovieStagingNumber;

  /**
   * Greatest pull, newtons. Beyond it the tie ends for good, and the report
   * gives the second. Absent, it never ends.
   *
   * @exclusiveMinimum 0
   */
  readonly breaks?: IAutoMovieStagingNumber;
}
