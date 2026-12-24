import type {
  IAutoMovieCompilerLocation,
  IAutoMovieStaging,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingReport,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsReportLocating } from "@automovie/kinematics";

import type { IPlace } from "../records/IPlace";
import type { IMember } from "../records/inputs/IMember";
import type { IRoot } from "../records/inputs/IRoot";
import { collectionKey } from "../records/inputs/collectionKey";
import { rootKey } from "../records/inputs/rootKey";
import type { ICompilationInput } from "./ICompilationInput";

/**
 * Put the present places of the statements into the report of a compilation. They
 * are the only places in it, and no computation sees them, so a line that moved
 * compiles nothing. A statement whose place is gone keeps the last one, with an error beside
 * those of the compilation.
 */
export function locateCompilation(
  seen: IPlace,
  { id, scope }: Pick<ICompilationInput, "id" | "scope">,
  answer: IAutoMovieStagingResult<IAutoMovieStagingCompilation, IAutoMovieStagingCompilation | null>,
): IAutoMovieStagingResult<IAutoMovieStagingCompilation, IAutoMovieStagingCompilation | null> {
  if (answer.value === null) return answer;
  const member: IMember | undefined = seen.forest.collections.get(collectionKey("staging", scope))?.members.get(
    id,
  );
  const root: IRoot | undefined = member &&
    seen.forest.roots.get(rootKey(seen.forest.kinds, member.scope[0] ?? member));
  if (!member || !root)
    throw new Error("A compiled staging is not declared: " + id);
  const staging: object = {
    ...member.data,
    statements: withPlaces(member.data.statements, root.locations),
  };
  const report: IAutoMovieStagingResult<IAutoMovieStagingReport, IAutoMovieStagingReport> = AutoMovieKinematicsReportLocating.locate(
    {
      report: answer.value.report,
      staging: staging as IAutoMovieStaging,
    },
  );
  const value: IAutoMovieStagingCompilation = {
    ...answer.value,
    report: report.value,
  };
  return report.success
    ? { ...answer, value }
    : {
        ...answer,
        success: false,
        value,
        errors: [...(answer.success ? [] : answer.errors), ...report.errors],
      };
}

/** Copy declared data with the places that were taken out of it when it came in. */
function withPlaces(
  value: unknown,
  locations: WeakMap<object, IAutoMovieCompilerLocation>,
): unknown {
  if (value === null || typeof value !== "object" || ArrayBuffer.isView(value))
    return value;
  if (Array.isArray(value))
    return value.map((item: unknown): unknown => withPlaces(item, locations));
  const location: IAutoMovieCompilerLocation | undefined = locations.get(value);
  return {
    ...Object.fromEntries(Object.entries(value).map(([name, item]) => [name, withPlaces(item, locations)])),
    ...(location && { location }),
  };
}
