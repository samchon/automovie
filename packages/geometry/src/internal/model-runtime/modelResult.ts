import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { ModelIssues } from "./ModelIssues";

/**
 * Build a value beside what differs in it from its declaration. A build that told an
 * error is a failure that brings its value, and `null` where there is none.
 */
export function modelResult<Value>(producer: string, read: (issues: ModelIssues) => Value): IAutoMovieResult<
  Value, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, Value | null
> {
  const issues: ModelIssues = new ModelIssues();
  let value: Value | null = null;
  try {
    value = read(issues);
    if (!issues.errors.length)
      return { success: true, value, ...(issues.warnings.length ? { warnings: issues.warnings } : {}) };
  } catch (error) {
    issues.collect(error, producer, []);
  }
  return {
    success: false,
    value,
    errors: issues.errors,
    ...(issues.warnings.length ? { warnings: issues.warnings } : {}),
  };
}
