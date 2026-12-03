import type { AutoMovieAnalysisDomain } from "./AutoMovieAnalysisDomain";

/**
 * One place a required answer is missing, at whatever granularity it is
 * missing.
 *
 * A run may be unsupported, skipped or stale, a metric may have no value, or a
 * domain may have no run; all share one row shape and one ordered list.
 */
export interface IAutoMovieAnalysisGap {
  /** Run this gap came from, or null when no run answered for the domain. */
  run: string | null;

  /** Domain the missing answer belongs to. */
  domain: AutoMovieAnalysisDomain;

  /**
   * Metric key, or null when the gap is about a whole run or an unanswered
   * domain.
   */
  metric: string | null;

  /**
   * Which kind of missing answer this is.
   *
   * `unsupported` copies a refused run or metric. `not-run` covers a skipped
   * run or metric, a run that read a superseded revision, and a required domain
   * nobody submitted a run for.
   */
  status: "unsupported" | "not-run";

  /** Non-blank statement of what is missing. */
  reason: string;

  /** Non-blank statement of the exact change that would fill it. */
  remedy: string;
}
