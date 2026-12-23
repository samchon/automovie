import type {
  AutoMovieExportMetric,
  IAutoMovieExportObservation,
} from "@automovie/interface";

/** The greatest observation of each metric, because an outcome states a metric once. */
export function mergeExportEvidence(
  observations: readonly IAutoMovieExportObservation[],
): IAutoMovieExportObservation[] {
  const greatest: Map<AutoMovieExportMetric, IAutoMovieExportObservation> =
    new Map();
  for (const observation of observations) {
    const former: IAutoMovieExportObservation | undefined = greatest.get(
      observation.metric,
    );
    if (!former || observation.maximum > former.maximum)
      greatest.set(observation.metric, observation);
  }
  return [...greatest.values()];
}
