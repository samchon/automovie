import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";

/**
 * The value of a result that a test or a tool needs without a finding.
 *
 * @param result What the compiler answered.
 * @returns The value.
 * @throws AggregateError with every finding when the result has one.
 */
export function requireArchetypeFixture<Value, Finding extends IAutoMovieError, Fallback>(
  result: IAutoMovieResult<Value, Finding, Fallback>,
): Value {
  if (!result.success)
    throw new AggregateError(
      result.errors,
      result.errors.map((error) => `${error.path}: ${error.reason}`).join("\n"),
    );
  return result.value;
}
