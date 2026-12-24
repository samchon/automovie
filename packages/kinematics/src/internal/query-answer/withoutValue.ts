import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";

/**
 * Hand on the findings of an answer without what it could still give, for a result
 * that has no place for a value beside its errors.
 */
export function withoutValue<Finding extends IAutoMovieError>(
  answer: IAutoMovieResult.IFailure<unknown, Finding>,
): IAutoMovieResult.IFailure<null, Finding> {
  return { ...answer, value: null };
}
