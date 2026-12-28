import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
import type { IAutoMovieFrameReference } from "./IAutoMovieFrameReference";

/**
 * The weighted mean of several frames.
 *
 * Places are averaged by weight. The attitude is the rotation nearest to all
 * attitudes under the same weights. Where no single rotation is nearest, that of the
 * frame with the greatest weight counts, with a finding.
 */
export interface IAutoMovieFrameBetween {
  /** The variant. */
  readonly type: "between";

  /**
   * The frames and their weights.
   *
   * @minItems 2
   */
  readonly members: readonly IAutoMovieFrameBetween.IMember[];
}
export namespace IAutoMovieFrameBetween {
  /** One averaged frame. */
  export interface IMember {
    /** The frame. */
    readonly frame: IAutoMovieFrameReference;

    /**
     * Its weight. Only ratios count, and at least one weight is positive.
     *
     * @minimum 0
     */
    readonly weight: IAutoMovieStagingNumber;
  }
}
