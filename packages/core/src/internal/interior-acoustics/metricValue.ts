import { IAutoMovieAnalysisMetric } from "@automovie/interface";

/*
 * Read one fixed analyzer metric key and return null for a sealed metric gap;
 * the analyzer's complete fixed-key population is required.
 */
export function metricValue(
  metrics: IAutoMovieAnalysisMetric[],
  key: string,
): number | null {
  return (
    metrics.find(
      (metric: IAutoMovieAnalysisMetric): boolean => metric.key === key,
    )!.value ?? null
  );
}
