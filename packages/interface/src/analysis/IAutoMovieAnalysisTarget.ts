import type { AutoMovieAnalysisComparison } from "./AutoMovieAnalysisComparison";

/**
 * One numeric target the production declares for one metric.
 *
 * The unit sits beside the value, since 300 lux and 300 candela are different
 * requirements. A target only narrows a verdict: one whose key names no metric
 * (`target-key-unknown`) or whose unit disagrees with its metric
 * (`target-unit-mismatch`) is dropped with a run warning, never treated as
 * satisfied. Keys and units compare as exact strings. Blank keys or units,
 * unknown comparisons and repeated keys are refused before any solver reads the
 * list.
 */
export interface IAutoMovieAnalysisTarget {
  /** Metric key this target applies to; unique within the target list. */
  key: string;

  /** Unit symbol the target is stated in, such as `lx`, `s`, `dB`. */
  unit: string;

  /** Target value in {@link unit}. */
  value: number;

  /** Whether the metric must reach the value or stay under it. */
  comparison: AutoMovieAnalysisComparison;
}
