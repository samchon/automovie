import type {
  IAutoMovieCompilerLocation,
  IAutoMovieStaging,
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
  const staging: object = {
    ...member.data,
    statements: withPlaces(member.data.statements, root.locations),
  };
  const report: IAutoMovieStagingResult<
    IAutoMovieStagingReport,
    IAutoMovieStagingReport
  > = AutoMovieKinematicsReportLocating.locate({
    report: answer.value,
    staging: staging as IAutoMovieStaging,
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
    ...Object.fromEntries(
      Object.entries(value).map(([name, item]) => [
        name,
        withPlaces(item, locations),
      ]),
    ),
    ...(location && { location }),
  };
}
