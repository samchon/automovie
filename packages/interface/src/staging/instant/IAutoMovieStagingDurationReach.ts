import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";

/**
 * A time that grows with a distance as a measured one did.
 *
 * It is `seconds` times `(distance now / distance)^power`. The distance now is the
 * one from `frame` at the earlier moment to `to` at the later one, so it follows a
 * target that has moved. The numbers belong to one kind of movement of one kind of
 * body, and whoever writes them says where they were measured. There is no law
 * that holds for all.
 */
export interface IAutoMovieStagingDurationReach {
  /** The variant. */
  readonly type: "reach";

  /** What covers the distance. */
  readonly frame: IAutoMovieFrameReference;

  /** Where it goes. */
  readonly to: IAutoMovieFrameReference;

  /**
   * Metres in the measured case.
   *
   * @exclusiveMinimum 0
   */
  readonly distance: number;

  /**
   * Seconds in the measured case.
   *
   * @exclusiveMinimum 0
   */
  readonly seconds: number;

  /**
   * How the time grows with the distance.
   *
   * @minimum 0
   */
  readonly power: number;
}
