import type {
  IAutoMovieCompilerLocation,
  IAutoMovieStaging,
  IAutoMovieStagingReport,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import { AutoMovieKinematicsReportLocating } from "@automovie/kinematics";

import type { IPlace } from "../records/IPlace";
import type { IMember } from "../records/inputs/IMember";
import type { IRoot } from "../records/inputs/IRoot";
import { collectionKey } from "../records/inputs/collectionKey";
import { rootKey } from "../records/inputs/rootKey";
import type { ICompilationInput } from "./ICompilationInput";

/**
 * Put the present source places of statements into a standalone staging report.
 */
export function locateReport(
  seen: IPlace,
  { id, scope }: Pick<ICompilationInput, "id" | "scope">,
  answer: IAutoMovieStagingResult<
    IAutoMovieStagingReport,
    IAutoMovieStagingReport | null
  >,
): IAutoMovieStagingResult<
  IAutoMovieStagingReport,
  IAutoMovieStagingReport | null
> {
  if (answer.value === null) return answer;
  const member: IMember | undefined = seen.forest.collections
    .get(collectionKey("staging", scope))
    ?.members.get(id);
  const root: IRoot | undefined = member &&
    seen.forest.roots.get(
      rootKey(seen.forest.kinds, member.scope[0] ?? member),
    );
  if (!member || !root)
    throw new Error("A compiled staging is not declared: " + id);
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
