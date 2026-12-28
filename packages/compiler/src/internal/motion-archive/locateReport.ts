import type {
  IAutoMovieCompilerLocation,
  IAutoMovieStaging,
  IAutoMovieStagingReport,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import { AutoMovieKinematicsReportLocating } from "@automovie/kinematics";

import type { IPlace } from "../records/IPlace";
import type { ICompilationInput } from "./ICompilationInput";
import { findStagingRoot } from "./findStagingRoot";

/**
 * Put the present source places of statements into a standalone staging report.
 */
export function locateReport(
  seen: IPlace,
  input: Pick<ICompilationInput, "id" | "scope">,
  answer: IAutoMovieStagingResult<
    IAutoMovieStagingReport,
    IAutoMovieStagingReport | null
  >,
): IAutoMovieStagingResult<
  IAutoMovieStagingReport,
  IAutoMovieStagingReport | null
> {
  if (answer.value === null) return answer;
  const found: ReturnType<typeof findStagingRoot> = findStagingRoot(seen, input);
  if (!found)
    throw new Error("A compiled staging is not declared: " + input.id);
  const { member, root } = found;
  const report: IAutoMovieStagingResult<
    IAutoMovieStagingReport,
    IAutoMovieStagingReport
  > = AutoMovieKinematicsReportLocating.locate({
    report: answer.value,
    staging: member.data as unknown as IAutoMovieStaging,
    locationOf: (
      statement: IAutoMovieStagingStatement,
    ): IAutoMovieCompilerLocation | undefined =>
      root.locations.get(statement),
  });
  return report.success
    ? { ...answer, value: report.value }
    : {
        ...answer,
        success: false,
        value: report.value,
        errors: [...(answer.success ? [] : answer.errors), ...report.errors],
      };
}
