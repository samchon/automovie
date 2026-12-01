/**
 * How one metric came out.
 *
 * `meets` and `misses` produced and compared a number; `untargeted` has a
 * number but no target; `unsupported` and `not-run` have no number and carry
 * the reason in the metric's gap. Validation requires `meets` and `misses` to
 * agree with the comparison direction.
 */
export type AutoMovieAnalysisMetricStatus =
  | "meets"
  | "misses"
  | "untargeted"
  | "unsupported"
  | "not-run";
