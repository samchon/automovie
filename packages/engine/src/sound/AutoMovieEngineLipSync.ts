/**
 * Thresholds of the lip-sync lag measurement, `measureLipSyncLag`.
 *
 * The lead (−45 ms) and lag (+125 ms) are the detectability thresholds of ITU-R
 * BT.1359-1. The window widens the speech span on each side so a lag up to a
 * quarter second is found. The minimum correlation is this measurement's own
 * default, not a value from the recommendation.
 */
export const AutoMovieEngineLipSync: Readonly<AutoMovieEngineLipSync.ITolerance> =
  {
    leadMilliseconds: -45,
    lagMilliseconds: 125,
    windowSeconds: 0.25,
    minimumCorrelation: 0.3,
  };

/** Named shapes of `AutoMovieEngineLipSync`. */
export namespace AutoMovieEngineLipSync {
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
