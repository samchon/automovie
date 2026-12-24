import { AutoMovieGeometryViolationCollector } from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

export function constraintResult<T>(
  path: string,
  evaluate: () => T,
): IAutoMovieResult<T, IAutoMovieConstraintError, null> {
  try {
    return { success: true, value: evaluate() };
  } catch (error) {
    const collector = new AutoMovieGeometryViolationCollector();
    collector.push(
      "type",
      path,
      error instanceof Error ? error.message : String(error),
      null,
    );
    const result = collector.toValidation();
    if (!result.success) return result;
    throw error;
  }
}
