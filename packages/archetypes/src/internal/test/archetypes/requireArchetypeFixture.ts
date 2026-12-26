import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";

/**
 * The value of a result that a test or a tool needs without a finding.
 *
 * @param result What the compiler answered.
 * @returns The value.
 * @throws Error that names every finding when the result has one, with the findings as its cause.
 */
export function requireArchetypeFixture<Value, Finding extends IAutoMovieError, Fallback>(
  result: IAutoMovieResult<Value, Finding, Fallback>,
): Value {
  if (!result.success)
    // Vitest shows an AggregateError only by its entries, and a finding is no error with a text.
    throw new Error(
      result.errors.map((error) => `${error.path}: ${error.reason}`).join("\n"),
      { cause: result.errors },
    );
  return result.value;
}
