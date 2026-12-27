import { LIP_SYNC_LAG_MILLISECONDS } from "../internal/lip-sync/LIP_SYNC_LAG_MILLISECONDS";
import { LIP_SYNC_LEAD_MILLISECONDS } from "../internal/lip-sync/LIP_SYNC_LEAD_MILLISECONDS";
import { LIP_SYNC_MINIMUM_CORRELATION } from "../internal/lip-sync/LIP_SYNC_MINIMUM_CORRELATION";
import { LIP_SYNC_WINDOW_SECONDS } from "../internal/lip-sync/LIP_SYNC_WINDOW_SECONDS";

/**
 * What a delivered dialogue line is held to by `measureLipSyncLag`.
 *
 * The lead (−45 ms) and lag (+125 ms) are the detectability thresholds of ITU-R
 * BT.1359-1, and decide the verdict. The window and the minimum correlation are
 * a delivery's own choice, handed to the measurement by its caller: the window
 * finds a lag of twice the accepted one, and the correlation is no value of the
 * recommendation.
 */
export namespace AutoMovieFilmLipSync {
  /** Earliest perceptible audio lead under ITU-R BT.1359-1, in milliseconds. */
  export const leadMilliseconds: number = LIP_SYNC_LEAD_MILLISECONDS;

  /** Latest perceptible audio lag under ITU-R BT.1359-1, in milliseconds. */
  export const lagMilliseconds: number = LIP_SYNC_LAG_MILLISECONDS;

  /** Search twice the lag allowance on each side, in seconds. */
  export const windowSeconds: number = LIP_SYNC_WINDOW_SECONDS;

  /** Delivery cutoff for a weak normalized peak, dimensionless. */
  export const minimumCorrelation: number = LIP_SYNC_MINIMUM_CORRELATION;

  /** The accepted lip-sync lag range and its measurement window. */
  export interface ITolerance {
    /** Earliest accepted lag, sound ahead of the picture, in milliseconds. */
    leadMilliseconds: number;

    /** Latest accepted lag, sound behind the picture, in milliseconds. */
    lagMilliseconds: number;

    /** Window widening on each side of the speech span, in seconds. */
    windowSeconds: number;

    /** Peak correlation below which the measurement is inconclusive. */
    minimumCorrelation: number;
  }
}
