import type { IAutoMovieCompilerRegistry, IAutoMovieModelReader, IAutoMovieResult } from "@automovie/interface";

import { ModelIssues } from "./ModelIssues";

export function modelAttempt<Value>(producer: string, read: (issues: ModelIssues) => Value): IAutoMovieResult<
  Value, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null
> {
  const issues: ModelIssues = new ModelIssues();
  try {
    const value = read(issues);
    if (issues.errors.length) throw issues;
    return { success: true, value, ...(issues.warnings.length ? { warnings: issues.warnings } : {}) };
  } catch (error) {
    issues.collect(error, producer, []);
    return { success: false, value: null, errors: issues.errors,
      ...(issues.warnings.length ? { warnings: issues.warnings } : {}) };
  }
}
