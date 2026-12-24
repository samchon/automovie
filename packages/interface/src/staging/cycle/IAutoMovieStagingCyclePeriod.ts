import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";
import type { IAutoMovieStagingScalar } from "../term/IAutoMovieStagingScalar";

/**
 * Seconds of one pass.
 *
 * Bounds never give way. A preferred period does, and the report states by how
 * much.
 */
export interface IAutoMovieStagingCyclePeriod {
  /**
   * Least seconds. Absent, the least time that the limits allow.
   *
   * @exclusiveMinimum 0
   */
  readonly least?: IAutoMovieStagingNumber;

  /**
   * Greatest seconds. Absent, no upper bound.
   *
   * @exclusiveMinimum 0
   */
  readonly most?: IAutoMovieStagingNumber;

  /**
   * Seconds wanted within the bounds, which may change from pass to pass, or the way that
   * is covered in each pass.
   */
  readonly prefers?: IAutoMovieStagingScalar | IAutoMovieStagingCyclePeriod.IWay;
}
export namespace IAutoMovieStagingCyclePeriod {
  /**
   * A pass that lasts as long as a frame needs for a way, such as a stride, the pitch of
   * a track or a tooth of a ratchet. So the passes follow each other faster where the
   * frame goes faster.
   *
   * The way is read from what is declared, the paths and the bases, and from nothing that
   * is solved. Every part of it counts, also one that leads back. Where the frame goes no
   * further, the last pass that it began lasts to the end of the cycle.
   */
  export interface IWay {
    /** The variant. */
    readonly type: "way";

    /** The frame whose origin moves. */
    readonly frame: IAutoMovieFrameReference;

    /** The frame in which the way is seen. */
    readonly in: IAutoMovieFrameReference;

    /**
     * Metres of way in one pass.
     *
     * @exclusiveMinimum 0
     */
    readonly metres: IAutoMovieStagingNumber;
  }
}
