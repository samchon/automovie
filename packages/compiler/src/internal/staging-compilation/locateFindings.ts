import type { IAutoMovieResolvedStaging, IAutoMovieResolvedStatement, IAutoMovieStagingResult } from "@automovie/interface";

import { locateStatement } from "./locateStatement";

/**
 * Lead the findings of a service to where the author wrote their statements.
 *
 * A service knows a statement by its number among the resolved ones. An author reads the place
 * in the declaration, where groups and cycles hold statements of their own.
 *
 * @param statements The statements in the numbers that the service was given.
 */
export function locateFindings<Value>(
  { staging }: IAutoMovieResolvedStaging,
  statements: readonly IAutoMovieResolvedStatement[],
  answer: IAutoMovieStagingResult<Value>,
): IAutoMovieStagingResult<Value> {
  if (answer.success) return answer;
  return {
    ...answer,
    errors: answer.errors.map((error) => {
      const [list, number, ...rest] = error.segments;
      const statement: IAutoMovieResolvedStatement | undefined =
        list === "statements" && typeof number === "number" ? statements[number] : undefined;
      return statement === undefined
        ? error
        : { ...error, segments: [...locateStatement(staging.statements, statement.address), ...rest] };
    }),
  };
}
