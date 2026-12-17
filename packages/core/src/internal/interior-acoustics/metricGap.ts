import { IAutoMovieAnalysisMetric } from "@automovie/interface";

/*
 * Read the corresponding fixed-key gap reason only after the response branch
 * established that metric is unavailable.
 */
export function metricGap(
  metrics: IAutoMovieAnalysisMetric[],
  key: string,
): string {
  return metrics.find(
    (candidate: IAutoMovieAnalysisMetric): boolean => candidate.key === key,
  )!.gap!.reason;
}
