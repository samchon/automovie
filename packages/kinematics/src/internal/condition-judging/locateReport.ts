import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieStagingReport,
  IAutoMovieStagingReportStatement,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsReportLocating } from "../../services/AutoMovieKinematicsReportLocating";
import { touchName } from "../contact-resting/touchName";
import { answerWith } from "../staged-answers/answerWith";
import { stagedFinding } from "../staged-motion/stagedFinding";
import { findDeclared } from "./findDeclared";

/**
 * Give each entry of a report the place at which its statement stands now.
 *
 * An entry whose statement is gone keeps its last place, so nothing that was told is lost.
 */
export function locateReport(
  props: AutoMovieKinematicsReportLocating.IProps,
): IAutoMovieStagingResult<IAutoMovieStagingReport, IAutoMovieStagingReport> {
  const { report, staging } = props;
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  if (report.staging !== staging.id)
    errors.push(stagedFinding(PRODUCER, {
      kind: "reference",
      segments: ["report", "staging"],
      value: report.staging,
      expected: `The staging "${staging.id}"`,
      reason: `The report speaks of the staging "${report.staging}" and not of "${staging.id}". Statements with equal names get their places.`,
      fix: "Give the report of this staging, or the staging of this report.",
    }));

  const statements: IAutoMovieStagingReportStatement[] = [];
  for (const [index, entry] of report.statements.entries()) {
    const { path } = entry.statement;
    const declared: IAutoMovieStagingStatement | null = sourceOf(path);
    if (declared !== null) {
      const { location: _former, ...told } = entry;
      statements.push(declared.location === undefined ? told : { ...told, location: declared.location });
    } else {
      statements.push(entry);
      const name: string = entry.statement.path.join("/");
      errors.push(stagedFinding(PRODUCER, {
        kind: "reference",
        segments: ["report", "statements", index, "statement"],
        value: name,
        expected: "A statement that the staging declares",
        reason: `The staging "${staging.id}" no longer has the statement "${name}". Its entry keeps the place that it had.`,
        fix: "Compile the staging again, because its report belongs to an earlier form of it.",
      }));
    }
  }
  return answerWith({ ...report, statements }, errors);

  /** A declared path owns its location. A generated relation belongs to its meeting. */
  function sourceOf(path: readonly string[]): IAutoMovieStagingStatement | null {
    const declared = findDeclared(staging.statements, path);
    if (declared !== null || path.length < 2) return declared;
    const id = path.at(-1)!;
    const suffix = id.slice(id.lastIndexOf("-") + 1);
    if (!/^[0-9]+$/u.test(suffix) || touchName(Number(suffix)) !== id) return null;
    const parent = findDeclared(staging.statements, path.slice(0, -1));
    return parent?.type === "meeting" && parent.law.type === "stick" ? parent : null;
  }
}

const PRODUCER: string = "AutoMovieKinematicsReportLocating.locate";
