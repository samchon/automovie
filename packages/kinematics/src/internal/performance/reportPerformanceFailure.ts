import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieCompilerRequest as Request,
  IAutoMovieCompilerSelection,
  IAutoMovieResult,
} from "@automovie/interface";

/** Binding runs outside a query. Publish its relative findings at this use,
 * keeping any findings already located by nested model and environment reads. */
export function reportPerformanceFailure<Value>(
  scope: Request,
  selection: IAutoMovieCompilerSelection<"performance">,
  failure: IAutoMovieResult.IFailure<Value, Finding>,
): IAutoMovieResult.IFailure<Value, Finding> {
  const relative = failure.errors.filter((error): error is Registry.IRelative<string> => error.path === "");
  if (!relative.length) return failure;
  const result = scope.run<never, string>({ selection }, () => ({
    success: false, value: null, errors: relative,
  }));
  if (result.success) return failure;
  const located = failure.errors.filter((error) => error.path !== "");
  return { ...failure, errors: located.length ? [...located, ...result.errors] : result.errors };
}
