/**
 * Every analysis domain a run may answer for; the list is closed so rollups
 * never silently drop an unknown domain.
 *
 * A domain with no adapter is answered by an `unsupported` run. Reports roll up
 * in the order of `AutoMovieEngineAnalysisDomains`, not this union's member
 * order.
 */
export type AutoMovieAnalysisDomain =
  | "daylight"
  | "artificial-light"
  | "thermal"
  | "moisture"
  | "air"
  | "acoustic";
