import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedMotion,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingReport,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IMovement } from "./IMovement";
import type { IPassState } from "./IPassState";
import type { IPasses } from "./IPasses";
import type { IPlayed } from "./IPlayed";
import type { ITimed } from "./ITimed";
import type { IWay } from "./IWay";
import { countErrors } from "./countErrors";
import { freeTimes } from "./freeTimes";
import { layWays } from "./layWays";
import { locateFindings } from "./locateFindings";
import { playMovement } from "./playMovement";
import { playSteps } from "./playSteps";
import { setTimes } from "./setTimes";
import { stiffLoose } from "./stiffLoose";
import { tellFree } from "./tellFree";
import { tellMissed } from "./tellMissed";

/** A finished motion with everything in it that is not as declared. */
interface IDrawn {
  readonly compilation: IAutoMovieStagingCompilation;
  readonly findings: readonly IPasses.IFinding[];
}

/**
 * Set the times of a staging, work out its movement, write and judge it.
 *
 * The movement is worked out again only where a distance or a limit of a rig asks for other
 * times, a counted number of times. Nothing changes a curve behind that, so the report speaks
 * of what is played. Findings of a round that was done again are gone with it.
 *
 * A motion that could be written is played, also with a fault in it, and the fault is told. A
 * failure names what could not be played, and its caller leaves that out. What the staging would
 * be without its corrections is only told in the report, so nothing is left out for it.
 */
export function playStaging(
  services: IPasses,
  staging: IAutoMovieResolvedStaging,
  reads: IAutoMovieResolvedReads,
): IAutoMovieStagingResult<IDrawn> {
  const findings: IPasses.IFinding[] = [];
  const passes: IPasses = { ...services, tell: (finding) => findings.push(finding) };
  const laid: IAutoMovieStagingResult<readonly IWay[]> = layWays({ passes, staging, reads });
  if (!laid.success) return laid;
  let state: IPassState = { durations: [], limits: new Map(), wanted: [], counts: new Map() };
  const first: ReturnType<typeof freeTimes> = freeTimes({
    staging,
    ways: laid.value,
    solve: (ways, keys) => setTimes({ passes, staging, reads, ways, keys, state }),
  });
  if (!first.success) return first;
  const { ways, keys, rings } = first.value;
  // Stated times that contradict each other are told once. Later ones hold while they add nothing.
  const again = (next: IPassState): IAutoMovieStagingResult<ITimed> => {
    const times: ReturnType<typeof setTimes> = setTimes({ passes, staging, reads, ways, keys, state: next });
    if (times.success) return times;
    return times.value !== null && countErrors(times) <= rings
      ? { success: true, value: times.value }
      : { success: false, value: null, errors: times.errors };
  };
  findings.push(...first.value.findings);
  let timed: ITimed = first.value.timed;
  let played: IPlayed;
  for (;;) {
    const one: ReturnType<typeof playSteps> = playSteps(timed, state, again);
    if (!one.success) return one;
    if (one.value.type === "played") {
      played = one.value;
      break;
    }
    ({ timed, state } = one.value);
  }
  findings.push(...tellFree(timed));

  const written: ReturnType<typeof writeMovement> = writeMovement(timed, played.movement, "");
  const motion: IAutoMovieStagedMotion | null = written.value;
  const faults: readonly IPasses.IFinding[] = written.success ? [] : written.errors;
  if (motion === null) return { success: false, value: null, errors: [...faults] };
  findings.push(...faults);
  const bare: ReturnType<typeof writeLaid> = writeLaid(timed, played.movement);
  if (!bare.success) findings.push(...bare.errors);
  const report: IAutoMovieStagingResult<IAutoMovieStagingReport> = passes.reportStaging(staging.staging.id, {
    // What was left out for its times has no entry, only its finding.
    staging: timed.staging,
    schedule: timed.schedule,
    motion,
    masses: played.movement.masses,
    laid: bare.value,
    held: played.held,
    rounds: played.rounds,
    untested: played.checked.untested,
    assumed: [
      ...timed.hurried.map((statement) => ({ statement, what: { type: "duration" as const } })),
      ...played.assumed,
    ],
  });
  if (!report.success) return report;
  return {
    success: true,
    value: {
      compilation: { motion, report: report.value },
      findings: [...findings, ...timed.told, ...tellMissed({ staging: timed.staging, report: report.value })],
    },
  };
}

/** The motion before anything was corrected, or `null` where nothing states one. */
function writeLaid(
  timed: ITimed,
  movement: IMovement,
): IAutoMovieStagingResult<IAutoMovieStagedMotion | null, IAutoMovieStagedMotion | null> {
  const isStated: boolean = timed.staging.statements.some(
    ({ statement }) => statement.type === "base" || statement.type === "path",
  );
  if (!isStated) return { success: true, value: null };
  const bare: IAutoMovieStagingResult<IMovement> = playMovement(timed, { ...movement, corrections: [] });
  return bare.success ? writeMovement(timed, bare.value, "/laid") : bare;
}

function writeMovement(
  { passes, staging, schedule }: ITimed,
  { pieces, masses }: IMovement,
  part: string,
): IAutoMovieStagingResult<IAutoMovieStagedMotion, IAutoMovieStagedMotion | null> {
  return locateFindings(
    staging,
    staging.statements,
    passes.writeMotion(`${staging.staging.id}${part}`, {
      staging, schedule, pieces, masses, loose: stiffLoose(staging, schedule), events: [],
    }),
  );
}
