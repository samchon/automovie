import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanError,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanFinding } from "./humanFinding";

/** Preserve independent measurements and locate each relative to its declaration. */
export function humanResult<Value>(
  producer: string,
  result: IAutoMovieResult<Value, IAutoMovieHumanError, null>,
): IAutoMovieResult<Value, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null> {
  const notices = result.warnings?.length ? { warnings: result.warnings.map(locate) } : {};
  if (result.success) return { success: true, value: result.value, ...notices };
  return { success: false, value: null, errors: result.errors.map(locate), ...notices };

  function locate(
    error: IAutoMovieHumanError,
  ): IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding> {
    const segments: (string | number)[] = error.path.split(".").slice(1)
      .map((segment: string): string | number => /^\d+$/u.test(segment) ? Number(segment) : segment);
    if (
      segments[0] === "body" ||
      segments[0] === "head" ||
      segments[0] === "extremities" ||
      segments[0] === "design"
    )
      segments.unshift("parameters");
    return {
      ...humanFinding(
        producer, error.kind === "measurement" ? "range" : "unsupported",
        segments, error.expected, error.reason,
        typeof error.value === "number" && Number.isFinite(error.value) ? error.value : null,
      ),
      severity: error.severity,
    };
  }
}
