import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedChoice,
  IAutoMovieResolvedCycle,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingCycle,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import type { IReading } from "./IReading";
import type { IReadingChoice } from "./IReadingChoice";
import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingReport } from "./IReadingReport";
import { addressKey } from "./addressKey";
import { boundMoments } from "./boundMoments";
import { checkMaterials } from "./checkMaterials";
import { checkNumber } from "./checkNumber";
import { checkPlaced } from "./checkPlaced";
import { checkWishes } from "./checkWishes";
import { closeReport } from "./closeReport";
import { countPasses } from "./countPasses";
import { createReading } from "./createReading";
import { findMoment } from "./findMoment";
import { findStop } from "./findStop";
import { listStatements } from "./listStatements";
import { orderFindings } from "./orderFindings";
import { readBody } from "./readBody";
import { readChoices } from "./readChoices";
import { readDecisions } from "./readDecisions";
import { readEntries } from "./readEntries";
import { refuseRings } from "./refuseRings";
import { shiftTimes } from "./shiftTimes";
import { warnUnused } from "./warnUnused";

/**
 * Read a staging: list its occurrences, turn their names into numbers, test them and bound
 * their moments.
 *
 * How often a cycle until a moment can run follows from these bounds. So the staging is read
 * with one pass of it first and again with as many as were counted, once for each cycle that
 * stands in another one.
 */
export function readStaging({ staging, rigs, decided = [] }: AutoMovieKinematicsStagingReading.IProps): IAutoMovieStagingResult<IAutoMovieResolvedStaging> {
  const needed: Map<string, number> = new Map<string, number>();
  for (;;) {
    const reading: IReading = createReading("AutoMovieKinematicsStagingReading.read", staging, rigs, readDecisions(decided, needed));
    const { report, entries, moments, durations } = reading;
    const { tolerance, clearance } = staging;
    for (const field of ["distance", "angle", "time"] as const) checkNumber(report, ["tolerance", field], tolerance[field], { above: 0 });
    checkNumber(report, ["clearance", "margin"], clearance?.margin, { least: 0, unit: "m" });
    checkNumber(report, ["clearance", "tolerance"], clearance?.tolerance, { above: 0, unit: "m" });
    checkMaterials(reading);
    listStatements(reading, staging.statements, ["statements"]);
    const statements: readonly IAutoMovieResolvedStatement[] = readEntries(reading);
    const bodies: readonly IAutoMovieResolvedBody[] = staging.bodies.flatMap((body, index: number): readonly IAutoMovieResolvedBody[] => {
      const read: IAutoMovieResolvedBody | null = readBody(reading, body, index, statements);
      return read === null ? [] : [read];
    });
    checkPlaced(reading);
    const end: number = staging.end === undefined ? 1 : findMoment(reading, { scope: reading.top, phase: 0, address: { path: [], passes: [] } }, staging.end, ["end"]);
    const choices: readonly IReadingChoice[] = readChoices(reading);
    const cycles: readonly IReadingEntry[] = entries.filter(({ node, open }): boolean => node.type === "cycle" && open);
    if (report.errors.length === 0) {
      warnUnused(reading, bodies, statements, choices, end);
      boundMoments(reading, bodies, statements, end);
      const counted: boolean = cycles.filter((entry: IReadingEntry): boolean => count(reading, entry, needed)).length > 0;
      if (counted && report.errors.length === 0) continue;
      refuseRings(reading, statements, choices);
      shiftTimes(reading, statements);
      checkWishes(reading, { staging, bodies, moments, durations, statements, choices: [], cycles: [] });
    }
    const ordered: IReadingReport = { ...report, errors: orderFindings(report.errors), warnings: orderFindings(report.warnings) };
    return closeReport(ordered, {
      staging, bodies, moments, durations, statements,
      choices: report.errors.length > 0 ? [] : choices.map((choice) => writeChoice(reading, choice)),
      cycles: report.errors.length > 0 ? [] : cycles.map((entry) => writeCycle(reading, entry)),
    });
  }
}

/** Count the passes of an open cycle, unless that was done, and tell whether there is a new count. */
function count(reading: IReading, entry: IReadingEntry, needed: Map<string, number>): boolean {
  const key: string = addressKey(entry.address);
  if (needed.has(key) || entry.node.type !== "cycle") return false;
  const passes: number | null = countPasses(reading, entry, entry.node);
  if (passes !== null) needed.set(key, passes);
  return passes !== null;
}

function writeChoice(reading: IReading, { entry, when, trials }: IReadingChoice): IAutoMovieResolvedChoice {
  const { address, node, moment, segments } = entry;
  const choice = node as IAutoMovieResolvedChoice["choice"];
  return {
    address, choice, moment: findMoment(reading, entry, choice.at, [...segments, "at"]), end: moment, when,
    groups: trials.map(({ statements }): readonly IAutoMovieResolvedStatement[] => statements),
  };
}

function writeCycle(reading: IReading, entry: IReadingEntry): IAutoMovieResolvedCycle {
  const { address, cycle, inside, node, segments } = entry;
  const from: number = findMoment(reading, entry, (node as IAutoMovieStagingCycle).from, [...segments, "from"]);
  return { address, until: findStop(reading, entry), passes: inside.length, begins: Int32Array.of(from, ...cycle!.begins.slice(0, inside.length)) };
}
