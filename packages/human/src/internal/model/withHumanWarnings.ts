import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";

/** Join the warnings of a preparation to those of what was made from it. */
export function withHumanWarnings<T, Finding extends IAutoMovieError, Fallback>(
  warnings: readonly Finding[] | undefined, result: IAutoMovieResult<T, Finding, Fallback>,
): IAutoMovieResult<T, Finding, Fallback> {
  return warnings?.length
    ? { ...result, warnings: [...warnings, ...result.warnings ?? []] }
    : result;
}
