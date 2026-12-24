import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";

/** What a result says is wrong, its errors before its warnings. */
export function listArchetypeFaults<Finding extends IAutoMovieError>(
  result: IAutoMovieResult<unknown, Finding, unknown>,
): readonly Finding[] {
  return [
    ...(result.success ? [] : result.errors),
    ...(result.warnings ?? []),
  ];
}
