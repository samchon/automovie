import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";

/**
 * The value of an answer, also of one that stands beside errors.
 *
 * What is wrong with it is handed on, so that a case is drawn and its report
 * names the fault. Only an answer without any value ends the case.
 *
 * @param found The findings of the case, to which those of the answer are added. Without a list they are printed.
 */
export function takeValue<T>(result: IAutoMovieResult<T, IAutoMovieError, T | null>, found?: IAutoMovieError[]): T {
  const findings: readonly IAutoMovieError[] = [...(result.success ? [] : result.errors), ...(result.warnings ?? [])];
  if (result.value === null) throw new AggregateError(findings, JSON.stringify(findings));
  if (found !== undefined) found.push(...findings);
  else for (const finding of findings) console.error(JSON.stringify(finding));
  return result.value;
}
