import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieStagingBindings,
  IAutoMovieStagingIntervalTracks,
  IAutoMovieStagingPhasePose,
  IAutoMovieStagingReport,
  IAutoMovieStagingReportStatement,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
  IAutoMovieStagingTracks,
} from "@automovie/interface";

import type { AutoMovieKinematicsReportLocating } from "../../services/AutoMovieKinematicsReportLocating";
import { touchName } from "../contact-resting/touchName";
import { answerWith } from "../staged-answers/answerWith";
import { stagedFinding } from "../staged-motion/stagedFinding";
import { acceptsRun } from "../staging-reading/acceptsRun";
import { intervalCoordinates } from "../staging-reading/intervalCoordinates";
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

  let statements: IAutoMovieStagingReportStatement[] | undefined;
  const declaredAt = findDeclared(staging.statements, generates);
  let counts: Map<IAutoMovieStagingIntervalTracks, number> | undefined;
  let phaseNames: Map<IAutoMovieStagingPhasePose, ReadonlySet<string>> | undefined;
  const locations = props.locationOf ? new Map<IAutoMovieStagingStatement, IAutoMovieStagingStatement["location"]>() : null;
  let destinations: Map<IAutoMovieStagingStatement, boolean> | undefined;
  for (let index: number = 0; index < report.statements.length; ++index) {
    const entry: IAutoMovieStagingReportStatement = report.statements[index]!;
    const declared: IAutoMovieStagingStatement | null = declaredAt(entry.statement);
    if (declared !== null) {
      let location = declared.location;
      if (locations && props.locationOf) {
        if (!locations.has(declared)) locations.set(declared, props.locationOf(declared));
        location = locations.get(declared);
      }
      let next: IAutoMovieStagingReportStatement;
      if (location === entry.location) {
        next = entry;
      } else if (location === undefined) {
        const { location: _former, ...told } = entry;
        next = told;
      } else {
        next = { ...entry, location };
      }
      if (next !== entry) statements ??= report.statements.slice(0, index);
      if (statements) statements.push(next);
    } else {
      if (statements) statements.push(entry);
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
  return answerWith(statements ? { ...report, statements } : report, errors);

  function generates(
    statement: IAutoMovieStagingStatement,
    rest: readonly string[],
  ): boolean {
    const id: string = rest.at(-1)!;
    // The part of a relation behind an exclusion has the number of that exclusion, from 1.
    // The declaration does not tell how many passes an exclusion that comes in every one has.
    if (statement.type === "relation" && rest.length === 1)
      return /^[1-9][0-9]*$/u.test(id) && (
        statement.except?.some(({ every }): boolean => every !== undefined) === true ||
        Number(id) <= (statement.except?.length ?? 0));
    if (
      statement.type === "meeting" &&
      (statement.law.type === "stick" ||
      statement.law.type === "solid") &&
      rest.length === 1
    ) {
      const suffix: string = id.slice(id.lastIndexOf("-") + 1);
      return /^[0-9]+$/u.test(suffix) && touchName(Number(suffix)) === id;
    }
    if (statement.type !== "group") return false;
    const { run } = statement;
    if (rest.length === 1 && run !== undefined && (id === run.end || id === run.id) && acceptsRun(run))
      return true;
    if (rest.length === 1 && statement.bindings !== undefined) {
      const { prefix, couplings }: IAutoMovieStagingBindings = statement.bindings;
      const suffix: string = id.slice(prefix.length);
      if (
        /^(0|[1-9][0-9]*)$/u.test(suffix) &&
        id.startsWith(prefix) &&
        Number(suffix) < couplings.length
      )
        return true;
    }
    if (statement.phasePose !== undefined) {
      const spec: IAutoMovieStagingPhasePose = statement.phasePose;
      if (
        statement.statements.some((one) => one.type === "group" && one.id === spec.into) &&
        Number.isSafeInteger(spec.repeat.count) &&
        spec.repeat.count >= 1 &&
        spec.repeat.cycle.length > 0
      ) {
        if (rest.length === 2 && rest[0] === spec.into && id === "phasePose")
          return true;
        if (rest.length === 1 && phaseInstantNames(spec).has(id))
          return true;
      }
    }
    if (statement.tracks === undefined) return false;
    const { end, into, prefix, source }: IAutoMovieStagingTracks = statement.tracks;
    let exists = destinations?.get(statement);
    if (exists === undefined) {
      exists = statement.statements.some((one) => one.type === "group" && one.id === into);
      (destinations ??= new Map()).set(statement, exists);
    }
    if (!exists) return false;
    if (rest.length === 1) return id === end;
    if (rest.length !== 2 || rest[0] !== into || !id.startsWith(prefix))
      return false;
    const ordinal: number = Number(id.slice(prefix.length));
    return Number.isSafeInteger(ordinal) && ordinal >= 0 && prefix + ordinal === id &&
      ordinal < (source.type === "samples" ? source.reads.length : count(source));
  }

  /** Collect all instant ids emitted by `expandPhasePose` for one phasePose declaration. */
  function phaseInstantNames(spec: IAutoMovieStagingPhasePose): ReadonlySet<string> {
    const known: ReadonlySet<string> | undefined = phaseNames?.get(spec);
    if (known !== undefined) return known;
    const names = new Set<string>([spec.end]);
    const count: number = spec.repeat.count;
    const singleUnsuffixed: boolean = count === 1 && spec.settle === undefined;
    for (let i: number = 0; i < count; ++i) {
      const beat: IAutoMovieStagingPhasePose.IBeat =
        count > 1 && i === 0 && spec.repeat.first !== undefined
          ? spec.repeat.first
          : count > 1 && i === count - 1 && spec.repeat.last !== undefined && spec.repeat.last.length > 0
            ? spec.repeat.last[i % spec.repeat.last.length]!
            : spec.repeat.cycle[i % spec.repeat.cycle.length]!;
      const suffix: string = singleUnsuffixed ? "" : String(i + 1);
      for (let k: number = 0; k < beat.keys.length; ++k)
        names.add(`${beat.keys[k]!.name}${suffix}`);
    }
    if (spec.settle !== undefined) {
      for (let k: number = 0; k < spec.settle.keys.length; ++k)
        names.add(spec.settle.keys[k]!.name);
    }
    (phaseNames ??= new Map()).set(spec, names);
    return names;
  }

  /** Count each interval source once. Its coordinates suffice, without reading values or preparing keys. */
  function count(source: IAutoMovieStagingIntervalTracks): number {
    const known: number | undefined = counts?.get(source);
    if (known !== undefined) return known;
    const size: number = intervalCoordinates(source).size;
    (counts ??= new Map()).set(source, size);
    return size;
  }
}

const PRODUCER: string = "AutoMovieKinematicsReportLocating.locate";
