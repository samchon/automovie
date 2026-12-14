import type { ISweepSample } from "./ISweepSample";

/**
 * A queued time cell whose endpoint geometry can serve both child cells.
 */
export interface ISweepCell {
  /**
   * Included opening sample.
   */
  start: ISweepSample;
  /**
   * Included closing sample.
   */
  end: ISweepSample;
}
