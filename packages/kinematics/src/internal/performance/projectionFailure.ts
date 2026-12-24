import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerLocated,
  IAutoMovieMotionError,
  IAutoMoviePerformanceReader,
  IAutoMovieResult,
} from "@automovie/interface";

/** A covered instant can still fail when a required pose cannot be realized. */
export function projectionFailure(
  sample: IAutoMovieResult.IFailure<null, IAutoMovieCompilerFinding>,
  subject: string,
  operation: string,
  instant: IAutoMoviePerformanceReader.IInstant,
): IAutoMovieResult.IFailure<null, IAutoMovieCompilerLocated<IAutoMovieMotionError>> {
  function locate(
    source: IAutoMovieCompilerFinding,
  ): IAutoMovieCompilerLocated<IAutoMovieMotionError> {
    return {
      domain: "motion",
      kind: source.kind === "reach"
        ? "reach"
        : source.kind === "service"
          ? "service"
          : "rule",
      severity: source.severity,
      performer: source.location?.subject ?? subject,
      act: source.location?.act ?? operation,
      instance: source.location?.instance ?? 0,
      axis: source.producer,
      path: source.path,
      segments: source.segments,
      sources: source.sources,
      iterations: source.iterations,
      location: { filmTime: instant.filmSecond, ...source.location },
      feasible: source.feasible ?? null,
      value: source.value,
      expected: source.expected,
      reason: source.reason,
      fix: source.fix,
      source,
    };
  }
  return {
    success: false,
    value: null,
    errors: sample.errors.map(locate),
    warnings: sample.warnings?.map(locate),
  };
}
