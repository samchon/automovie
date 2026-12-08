import { IAutoMovieAnalysisTarget } from "@automovie/interface";

export function analysisSettingsTargets(
  targets: readonly IAutoMovieAnalysisTarget[],
): IAutoMovieAnalysisTarget[] {
  return targets.map(
    (target: IAutoMovieAnalysisTarget): IAutoMovieAnalysisTarget => ({
      key: target.key,
      unit: target.unit,
      value: target.value,
      comparison: target.comparison,
    }),
  );
}
