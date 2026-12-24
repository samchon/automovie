import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";

/** Report admission failures from a geometry operation at its input. */
export function evaluateConstraint<T>(
  path: string,
  read: () => T,
): IAutoMovieResult<T, IAutoMovieConstraintError, null> {
  try {
    return { success: true, value: read() };
  } catch (error) {
    const issues = new AutoMovieGeometryViolationCollector();
    issues.push(
      "type",
      path,
      error instanceof Error ? error.message : String(error),
      null,
    );
    const result = issues.toValidation();
    if (!result.success) return result;
    throw error;
  }
}
