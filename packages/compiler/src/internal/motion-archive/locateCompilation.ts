import type {
  IAutoMovieStagingCompilation,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IPlace } from "../records/IPlace";
import type { ICompilationInput } from "./ICompilationInput";
import { locateReport } from "./locateReport";

/**
 * Put the present places of the statements into the report of a compilation. They
 * are the only places in it, and no computation sees them, so a line that moved
 * compiles nothing. A statement whose place is gone keeps the last one, with an error beside
 * those of the compilation.
 */
export function locateCompilation(
  seen: IPlace,
  input: Pick<ICompilationInput, "id" | "scope">,
  answer: IAutoMovieStagingResult<
    IAutoMovieStagingCompilation,
    IAutoMovieStagingCompilation | null
  >,
): IAutoMovieStagingResult<
  IAutoMovieStagingCompilation,
  IAutoMovieStagingCompilation | null
> {
  if (answer.value === null) return answer;
  const located = locateReport(seen, input, {
    ...(answer.success ? { success: true as const } : { success: false as const, errors: answer.errors }),
    ...(answer.warnings ? { warnings: answer.warnings } : {}),
    value: answer.value.report,
  });
  const value: IAutoMovieStagingCompilation = {
    ...answer.value,
    report: located.value!,
  };
  return located.success
    ? { ...answer, value }
    : {
        ...answer,
        success: false,
        value,
        errors: located.errors,
      };
}
