/**
 * What a delivered dialogue line is held to by `measureLipSyncLag`.
 *
 * The lead (−45 ms) and lag (+125 ms) are the detectability thresholds of ITU-R
 * BT.1359-1, and decide the verdict. The window and the minimum correlation are
 * a delivery's own choice, handed to the measurement by its caller: the window
 * finds a lag of twice the accepted one, and the correlation is no value of the
 * recommendation.
 */
export const AutoMovieFilmLipSync: Readonly<AutoMovieFilmLipSync.ITolerance> =
  {
    leadMilliseconds: -45,
    lagMilliseconds: 125,
    windowSeconds: 0.25,
    minimumCorrelation: 0.3,
  };

/** Named shapes of `AutoMovieFilmLipSync`. */
export namespace AutoMovieFilmLipSync {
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
