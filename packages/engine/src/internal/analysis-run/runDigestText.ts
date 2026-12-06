import { IAutoMovieAnalysisMetric, IAutoMovieAnalysisRun, IAutoMovieAnalysisSample, IAutoMovieAnalysisWarning } from "@automovie/interface";

/*
 * Encode the covered run fields as fixed-order JSON-array lines, borrowing
 * typed data without admission. Solved outcomes emit metric/sample/warning
 * rows; other outcomes emit reason/remedy. Work and temporary line/text storage
 * scale with encoded characters and entries; no encoding or verdict is cached,
 * and only the text escapes to the digest caller.
 */
export function runDigestText(run: Omit<IAutoMovieAnalysisRun, "digest">): string {
  const lines: string[] = [
    JSON.stringify([
      run.protocol,
      run.version,
      run.id,
      run.domain,
      run.subject,
      run.inputRevision,
      run.solver.id,
      run.solver.version,
      run.solver.model,
      run.settings,
      run.outcome.success ? "solved" : run.outcome.type,
    ]),
  ];
  if (run.outcome.success) {
    run.outcome.metrics.forEach((metric: IAutoMovieAnalysisMetric): void => {
      lines.push(
        JSON.stringify([
          metric.key,
          metric.unit,
          metric.value,
          metric.target,
          metric.comparison,
          metric.status,
          metric.gap?.reason ?? null,
          metric.gap?.remedy ?? null,
        ]),
      );
    });
    run.outcome.samples.forEach((sample: IAutoMovieAnalysisSample): void => {
      lines.push(
        JSON.stringify([
          sample.id,
          sample.key,
          sample.position.x,
          sample.position.y,
          sample.position.z,
          sample.value,
        ]),
      );
    });
    run.outcome.warnings.forEach(
      (warning: IAutoMovieAnalysisWarning): void => {
        lines.push(
          JSON.stringify([warning.code, warning.subject, warning.detail]),
        );
      },
    );
  } else lines.push(JSON.stringify([run.outcome.reason, run.outcome.remedy]));
  return lines.join("\n");
}
