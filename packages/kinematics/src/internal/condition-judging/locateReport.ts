import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieStagingReport,
  IAutoMovieStagingReportStatement,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsReportLocating } from "../../services/AutoMovieKinematicsReportLocating";
import { findDeclared } from "./findDeclared";
import { judgeFinding } from "./judgeFinding";

const PRODUCER: string = "AutoMovieKinematicsReportLocating.locate";

/** Give each entry of a report the place at which its statement stands now. */
export function locateReport(
  props: AutoMovieKinematicsReportLocating.IProps,
): IAutoMovieStagingResult<IAutoMovieStagingReport> {
  const { report, staging } = props;
  if (report.staging !== staging.id)
    return {
      success: false,
      value: null,
      errors: [judgeFinding(PRODUCER, {
        kind: "reference",
        segments: ["report", "staging"],
        value: report.staging,
        expected: `The staging "${staging.id}"`,
        reason: `The report speaks of the staging "${report.staging}" and not of "${staging.id}".`,
        fix: "Give the report of this staging, or the staging of this report.",
      })],
    };

  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  const statements: IAutoMovieStagingReportStatement[] = [];
  for (const [index, entry] of report.statements.entries()) {
    const declared: IAutoMovieStagingStatement | null = findDeclared(staging.statements, entry.statement.path);
    if (declared !== null) statements.push({ ...entry, location: declared.location });
    else {
      const name: string = entry.statement.path.join("/");
      errors.push(judgeFinding(PRODUCER, {
        kind: "reference",
        segments: ["report", "statements", index, "statement"],
        value: name,
        expected: "A statement that the staging declares",
        reason: `The staging "${staging.id}" no longer has the statement "${name}".`,
        fix: "Compile the staging again, because its report belongs to an earlier form of it.",
      }));
    }
  }
  if (errors.length) return { success: false, value: null, errors };
  return { success: true, value: { ...report, statements } };
}
