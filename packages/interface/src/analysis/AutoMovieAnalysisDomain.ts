/**
 * The domain an analysis run answers for. A domain with no adapter yields an
 * `unsupported` run.
 */
export type AutoMovieAnalysisDomain =
  | "daylight"
  | "artificial-light"
  | "thermal"
  | "moisture"
  | "air"
  | "acoustic";
