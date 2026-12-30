import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedChoice,
  IAutoMovieResolvedCycle,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStaging,
  IAutoMovieStagingCycle,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import type { IReading } from "./IReading";
import type { IReadingChoice } from "./IReadingChoice";
import type { IReadingEntry } from "./IReadingEntry";
import { addressKey } from "./addressKey";
import { admitManner } from "./admitManner";
import { answerReading } from "./answerReading";
import { boundMoments } from "./boundMoments";
import { boundTracks } from "./boundTracks";
import { boundWays } from "./boundWays";
import { checkMaterials } from "./checkMaterials";
import { checkPlaced } from "./checkPlaced";
import { checkWishes } from "./checkWishes";
import { choiceMoment } from "./choiceMoment";
import { coordinateTracks } from "./coordinateTracks";
import { countPasses } from "./countPasses";
import { createReading } from "./createReading";
import { endMoment } from "./endMoment";
import { findMoment } from "./findMoment";
import { findStop } from "./findStop";
import { indexChanges } from "./indexChanges";
import { listNodes } from "./listNodes";
import { listStagingRemedies } from "./listStagingRemedies";
import { listStatements } from "./listStatements";
import { partRelations } from "./partRelations";
import { prepareBounds } from "./prepareBounds";
import { readBody } from "./readBody";
import { readChoices } from "./readChoices";
import { readDecisions } from "./readDecisions";
import { readEntries } from "./readEntries";
import { readMended } from "./readMended";
import { refuseRings } from "./refuseRings";
import { shiftTimes } from "./shiftTimes";
import { warnUnused } from "./warnUnused";

/** Read a staging, without the parts that cannot be read. `null` when no body is left. */
export function readStaging(
  { staging, rigs, decided = [], goesOn = [] }: AutoMovieKinematicsStagingReading.IProps,
): IAutoMovieStagingResult<IAutoMovieResolvedStaging, IAutoMovieResolvedStaging | null> {
  const tracks: Reading.IReadingReport = Reading.openReport(
    "AutoMovieKinematicsStagingReading.read",
  );
  const { value, errors, warnings, leftOut }: ReturnType<typeof readMended<IAutoMovieStaging, IAutoMovieResolvedStaging>> = readMended(
    coordinateTracks(staging, tracks),
    {
      read: (text: IAutoMovieStaging): IRead =>
        readText(text, rigs, decided, goesOn),
      isLeft: ({ bodies }): boolean => bodies.length > 0,
      propose: listStagingRemedies,
      order: ["bodies", "statements"],
    },
  );
  return answerReading(
    value === null || leftOut.length === 0 ? value : { ...value, leftOut },
    tracks.errors.length === 0 ? errors : [...tracks.errors, ...errors],
    warnings,
  );
}

/** One reading. Its value counts only when the report has no error. */
interface IRead {
  readonly report: Reading.IReadingReport;
  readonly value: IAutoMovieResolvedStaging;
}

/**
 * Read a staging as it stands: list its occurrences, turn their names into numbers, test them
 * and bound their moments.
 *
 * How often a cycle until a moment can run follows from these bounds. So the staging is read
 * with one pass of it first and again with as many as were counted, once for each cycle that
 * stands in another one.
 */
function readText(
  staging: IAutoMovieStaging,
  rigs: AutoMovieKinematicsStagingReading.IProps["rigs"],
  decided: NonNullable<AutoMovieKinematicsStagingReading.IProps["decided"]>,
  goesOn: NonNullable<AutoMovieKinematicsStagingReading.IProps["goesOn"]>,
): IRead {
  const needed: Map<string, number> = new Map<string, number>();
  const begins: ReadonlySet<string> = new Set(
    listNodes(staging.statements).flatMap((node): readonly string[] =>
      (node.type === "replace" ? node.begins.map(({ body }): string => body) : [])),
  );
  let pass: number = 0;
  let baseWarnings: Reading.IReadingReport["warnings"] | undefined;
  for (;; ++pass) {
    const reading: IReading = createReading(
      "AutoMovieKinematicsStagingReading.read",
      staging,
      rigs,
      readDecisions(decided, needed),
    );
    const { report, entries, moments, durations } = reading;
    if (pass === 0) {
      const { tolerance, clearance } = staging;
      for (const field of ["distance", "angle", "time"] as const)
        Reading.checkNumber(report, ["tolerance", field], tolerance[field], { above: 0 });
      Reading.checkNumber(report, ["clearance", "margin"], clearance?.margin, {
        least: 0,
        unit: "m",
      });
      Reading.checkNumber(
        report,
        ["clearance", "tolerance"],
        clearance?.tolerance,
        {
          above: 0,
          unit: "m",
        },
      );
      checkMaterials(reading);
      if (report.warnings.length > 0) baseWarnings = report.warnings.slice();
    } else if (baseWarnings !== undefined) {
      for (let i: number = 0; i < baseWarnings.length; ++i)
        report.warnings.push(baseWarnings[i]!);
    }
    listStatements(reading, staging.statements, ["statements"]);
    partRelations(reading);
    if (reading.manners.length > 0) reading.pendingManners = new Map();
    const statements: IAutoMovieResolvedStatement[] = readEntries(
      reading,
    );
    const changes = indexChanges(statements);
    const bodies: IAutoMovieResolvedBody[] = [];
    for (let index: number = 0; index < staging.bodies.length; ++index) {
      const body = staging.bodies[index]!;
      if (reading.bodies.get(body.id) !== index) continue;
      const read: IAutoMovieResolvedBody | null = readBody(
        reading,
        body,
        index,
        changes.get(body.id) ?? [],
        begins,
      );
      if (read !== null) bodies.push(read);
    }
    // What an earlier motion left counts at the begin alone.
    const continuing: string[] = [];
    for (let i: number = 0; i < bodies.length; ++i) {
      const { id, from } = bodies[i]!;
      if (from === 0 && goesOn.includes(id)) continuing.push(id);
    }
    checkPlaced(reading, continuing);
    const end: number = staging.end === undefined
      ? 1
      : endMoment(reading, staging.end);
    boundWays(reading, statements);
    boundTracks(reading);
    const choices: readonly IReadingChoice[] = readChoices(
      statements.length === reading.numbered.length ? { ...reading, resolved: statements } : reading,
    );
    const cycles: readonly IReadingEntry[] = entries.filter(
      ({ node, open }): boolean => node.type === "cycle" && open,
    );
    if (report.errors.length === 0) {
      boundMoments(reading, bodies, statements, end);
      let counted: boolean = false;
      if (cycles.length) {
        const distances = prepareBounds(reading);
        for (const entry of cycles)
          if (count(reading, entry, needed, distances)) counted = true;
      }
      if (counted && report.errors.length === 0) continue;
      warnUnused(reading, bodies, statements, choices, end);
      refuseRings(reading, statements, choices);
      shiftTimes(reading, statements);
      admitManner.confirm(reading, statements);
      checkWishes(reading, {
        staging,
        bodies,
        moments,
        durations,
        statements,
        choices: [],
        cycles: [],
      });
    }
    return {
      report,
      value: {
        staging,
        bodies,
        moments,
        durations,
        statements,
        choices: report.errors.length > 0
          ? []
          : choices.map((choice) => writeChoice(reading, choice)),
        cycles: report.errors.length > 0
          ? []
          : cycles.map((entry) => writeCycle(reading, entry)),
      },
    };
  }
}

/** Count the passes of an open cycle, unless that was done, and tell whether there is a new count. */
function count(
  reading: IReading,
  entry: IReadingEntry,
  needed: Map<string, number>,
  distances: ReturnType<typeof prepareBounds>,
): boolean {
  const key: string = addressKey(entry.address);
  if (needed.has(key) || entry.node.type !== "cycle") return false;
  const passes: number | null = countPasses(
    reading,
    entry,
    entry.node,
    distances,
  );
  if (passes !== null) needed.set(key, passes);
  return passes !== null;
}

function writeChoice(
  reading: IReading,
  { entry, when, trials }: IReadingChoice,
): IAutoMovieResolvedChoice {
  const { address, node, moment } = entry;
  return {
    address,
    choice: node as IAutoMovieResolvedChoice["choice"],
    moment: choiceMoment(reading, entry),
    end: moment,
    when,
    groups: trials.map(
      ({ statements }): readonly IAutoMovieResolvedStatement[] => statements,
    ),
  };
}

function writeCycle(
  reading: IReading,
  entry: IReadingEntry,
): IAutoMovieResolvedCycle {
  const { address, cycle, node, segments } = entry;
  const passes: number = cycle!.passes.length;
  const from: number = findMoment(
    reading,
    entry,
    (node as IAutoMovieStagingCycle).from,
    [...segments, "from"],
  );
  return {
    address,
    until: findStop(reading, entry),
    passes,
    begins: Int32Array.from([from, ...cycle!.begins.slice(0, passes)]),
  };
}
