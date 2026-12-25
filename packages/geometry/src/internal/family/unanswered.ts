import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";

/** The answer to a question about a thing of which nothing could be made. */
export function unanswered<Finding extends IAutoMovieError>(
  thing: IAutoMovieResult<unknown, Finding, unknown>,
): IAutoMovieResult.IFailure<null, Finding> {
  return {
    success: false,
    value: null,
    errors: thing.success ? [] : thing.errors,
    ...(thing.warnings && { warnings: thing.warnings }),
  };
}
