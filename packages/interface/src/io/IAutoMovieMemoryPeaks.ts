/**
 * Componentwise maxima of host-observed used heap and resident bytes during a
 * run.
 *
 * The host chooses sample times and initializes the accumulator; the two maxima
 * may occur at different instants, and inter-sample peaks stay unknown.
 */

export interface IAutoMovieMemoryPeaks {
  /** Observed managed heap peak in bytes. */
  heap: number;

  /** Observed resident memory peak in bytes. */
  rss: number;
}
