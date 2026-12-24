import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieCompilerSelection,
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieCompilerRequest as Request,
} from "@automovie/interface";

/** Binding runs outside a query. Publish its relative findings at this use,
 * keeping any findings already located by nested model and environment reads. */
export function reportPerformanceFailure<Value>(
  scope: Request,
  selection: IAutoMovieCompilerSelection<"performance">,
  failure: IAutoMovieResult.IFailure<Value, Finding>,
): IAutoMovieResult.IFailure<Value, Finding> {
  // A query sorts by path. Binding has already ordered its independent
  // diagnostics by input, including any intervening nested reads.
  const relative = (error: Finding): error is Registry.IRelative<string> => error.path ===
    "";
  if (!failure.errors.some(relative)) return failure;
  const errors = failure.errors.flatMap((error) => {
    if (!relative(error)) return [error];
    const result = scope.run<never, string>({ selection }, () => ({
      success: false,
      value: null,
      errors: [error],
    }));
    return result.success ? [error] : result.errors;
  });
  return { ...failure, errors };
}
