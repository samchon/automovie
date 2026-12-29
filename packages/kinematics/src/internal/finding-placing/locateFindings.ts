import type {
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IPasses } from "../leg-solving/IPasses";
import { locateStatement } from "./locateStatement";

/**
 * Lead the findings of a service to where the author wrote their statements.
 *
 * A service knows a statement by its number among the resolved ones. An author reads the place
 * in the declaration, where groups and cycles hold statements of their own. Warnings are led
 * there like errors, also those beside a value.
 *
 * @param statements The statements in the numbers that the service was given.
 */
export function locateFindings<Value, Fallback>(
  { staging }: IAutoMovieResolvedStaging,
  statements: readonly IAutoMovieResolvedStatement[],
  answer: IAutoMovieStagingResult<Value, Fallback>,
): IAutoMovieStagingResult<Value, Fallback> {
  if (answer.success && !answer.warnings?.length) return answer;
  let paths: Map<IAutoMovieResolvedStatement, readonly (string | number)[]> | undefined;
  const locate = (finding: IPasses.IFinding): IPasses.IFinding => {
    const [list, number, ...rest] = finding.segments;
    const statement: IAutoMovieResolvedStatement | undefined =
      list === "statements" && typeof number === "number"
        ? statements[number]
        : undefined;
    if (statement === undefined) return finding;
    let path = paths?.get(statement);
    if (!path) {
      path = locateStatement(staging.statements, statement.address);
      (paths ??= new Map()).set(statement, path);
    }
    return { ...finding, segments: [...path, ...rest] };
  };
  const warnings = answer.warnings === undefined
    ? {}
    : { warnings: answer.warnings.map(locate) };
  return answer.success
    ? { ...answer, ...warnings }
    : { ...answer, ...warnings, errors: answer.errors.map(locate) };
}
