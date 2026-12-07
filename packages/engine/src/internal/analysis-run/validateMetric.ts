import {
  IAutoMovieAnalysisMetric,
  type IAutoMovieViolationAppendTextSink,
} from "@automovie/interface";

import { analysisTargetMet } from "./analysisTargetMet";

/*
 * Check one metric's value, gap, target and verdict against each other under
 * the typed nested-record premise.
 *
 * A null value requires an unsupported/not-run status and a nonblank
 * reason/remedy; a present value requires a measurement, no gap and either
 * no target or a target with one of the two inclusive directions. Judged
 * status is derived again from that direction, with no key exception, numerical
 * tolerance or unit conversion.
 *
 * The received-run validator and seal reach this private helper through the
 * same contents walk and collector. Errors use the supplied metric path, while
 * arbitrary nested containers remain outside this semantic check.
 *
 * Scalar work is constant per metric and nonblank string checks depend on
 * character counts; no other metric is searched. Each contents pass revalidates
 * the mutable record with no retained verdict. Appended violations may
 * reference metric fragments and remain owned by the caller's collector.
 */
export function validateMetric(
  metric: IAutoMovieAnalysisMetric,
  path: string,
  out: IAutoMovieViolationAppendTextSink,
): void {
  if (metric.value === null) {
    if (metric.status !== "unsupported" && metric.status !== "not-run")
      out.push(
        "type",
        `${path}.status`,
        `metric "${metric.key}" produced no value, so its status must be "unsupported" or "not-run", but was ${String(metric.status)}`,
        metric.status,
      );
    if (metric.gap === null)
      out.push(
        "type",
        `${path}.gap`,
        `metric "${metric.key}" produced no value and must state the reason and the remedy`,
        metric.gap,
      );
    else {
      out.nonEmpty(
        `${path}.gap.reason`,
        metric.gap.reason,
        "metric gap reason",
      );
      out.nonEmpty(
        `${path}.gap.remedy`,
        metric.gap.remedy,
        "metric gap remedy",
      );
    }
    if (metric.target !== null)
      out.push(
        "type",
        `${path}.target`,
        `metric "${metric.key}" produced no value, so it cannot be compared to a target`,
        metric.target,
      );
    if (metric.comparison !== null)
      out.push(
        "type",
        `${path}.comparison`,
        `metric "${metric.key}" produced no value, so it carries no comparison`,
        metric.comparison,
      );
    return;
  }
  if (metric.gap !== null)
    out.push(
      "type",
      `${path}.gap`,
      `metric "${metric.key}" carries a value, so it cannot also carry a gap`,
      metric.gap,
    );
  if (metric.status === "untargeted") {
    if (metric.target !== null || metric.comparison !== null)
      out.push(
        "type",
        `${path}.target`,
        `metric "${metric.key}" is untargeted, so it must carry neither a target nor a comparison`,
        metric.target,
      );
    return;
  }
  // The metric record does not tie its status to its value, so a valued
  // metric that reports a value-less status is refused here.
  if (metric.status !== "meets" && metric.status !== "misses") {
    out.push(
      "type",
      `${path}.status`,
      `metric "${metric.key}" carries a value, so its status must be "meets", "misses" or "untargeted", but was ${metric.status}`,
      metric.status,
    );
    return;
  }
  if (metric.target === null || metric.comparison === null) {
    out.push(
      "type",
      `${path}.target`,
      `metric "${metric.key}" reports "${metric.status}", so it must carry the target and the direction it was judged against`,
      metric.target,
    );
    return;
  }

  const verdict: "meets" | "misses" = analysisTargetMet(
    metric.value,
    metric.target,
    metric.comparison,
  )
    ? "meets"
    : "misses";
  if (verdict !== metric.status)
    out.push(
      "type",
      `${path}.status`,
      `metric "${metric.key}" reports "${metric.status}" while ${metric.value} ${metric.comparison} ${metric.target} ${verdict === "meets" ? "holds" : "fails"}`,
      metric.status,
    );
}
