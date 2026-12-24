import type {
  IAutoMovieCompilerReference,
  IAutoMovieDeclaration,
  IAutoMovieRig,
  IAutoMovieStagedMotion,
  IAutoMovieStaging,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingContinuation,
  IAutoMovieStagingReport,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IMovement } from "./IMovement";
import type { IPassState } from "./IPassState";
import type { IPasses } from "./IPasses";
import type { IPlayed } from "./IPlayed";
import type { ITimed } from "./ITimed";
import type { IWay } from "./IWay";
import { failMissed } from "./failMissed";
import { layWays } from "./layWays";
import { locateFindings } from "./locateFindings";
import { playMovement } from "./playMovement";
import { playSteps } from "./playSteps";
import { readDeclaration } from "./readDeclaration";
import { refuseFree } from "./refuseFree";
import { refuseMissing } from "./refuseMissing";
import { setTimes } from "./setTimes";
import { stagingFinding } from "./stagingFinding";
import { stretchTimes } from "./stretchTimes";

/**
 * Compile one staging: read it, set its times, work out its movement, write and judge it.
 *
 * The movement is worked out again only where a limit of a rig needs more time, a counted
 * number of times. Nothing changes a curve behind that, so the report speaks of what is
 * played.
 */
export function compileStaging(props: {
  readonly passes: IPasses;
  readonly staging: IAutoMovieStaging;
  readonly continues: IAutoMovieStagingContinuation | null;
  readonly rig: (
    reference: IAutoMovieCompilerReference<IAutoMovieDeclaration["type"]>,
  ) => IAutoMovieStagingResult<IAutoMovieRig>;
}): IAutoMovieStagingResult<IAutoMovieStagingCompilation> {
  const { passes } = props;
  const read: ReturnType<typeof readDeclaration> = readDeclaration(props);
  if (!read.success) return read;
  const { staging, reads } = read.value;
  const missing: ReturnType<typeof refuseMissing> = [
    ...(props.continues === null
      ? []
      : [
          stagingFinding({
            kind: "unsupported",
            segments: [],
            value: props.continues.second,
            expected: "A staging that begins at stated places",
            reason: "The state of an earlier motion cannot be taken over yet.",
            fix: "Give every body a start.",
          }),
        ]),
    ...refuseMissing(staging),
  ];
  if (missing.length > 0) return { success: false, value: null, errors: missing };

  const ways: IAutoMovieStagingResult<readonly IWay[]> = layWays({ passes, staging, reads });
  if (!ways.success) return ways;
  const solve = (state: IPassState): IAutoMovieStagingResult<ITimed> =>
    setTimes({ passes, staging, reads, ways: ways.value, state });
  let state: IPassState = { durations: [], wanted: [], refused: new Set(), counts: new Map() };
  const first: IAutoMovieStagingResult<ITimed> = solve(state);
  if (!first.success) return first;
  const free: ReturnType<typeof refuseFree> = refuseFree(first.value);
  if (free.length > 0) return { success: false, value: null, errors: free };
  let timed: ITimed = first.value;
  let played: IPlayed;
  for (;;) {
    const one: IAutoMovieStagingResult<IPlayed> = playSteps(timed);
    if (!one.success) return one;
    played = one.value;
    const stretched: ReturnType<typeof stretchTimes> = stretchTimes(timed, state, played.checked.violations, solve);
    if (stretched.next === null) {
      played = { ...played, rounds: [...played.rounds, ...stretched.rounds] };
      break;
    }
    ({ timed, state } = stretched.next);
  }

  const motion: IAutoMovieStagingResult<IAutoMovieStagedMotion> = writeMovement(timed, played.movement, "");
  if (!motion.success) return motion;
  const laid: IAutoMovieStagingResult<IAutoMovieStagedMotion | null> = writeLaid(timed, played.movement);
  if (!laid.success) return laid;
  const report: IAutoMovieStagingResult<IAutoMovieStagingReport> = passes.reportStaging(staging.staging.id, {
    staging,
    schedule: timed.schedule,
    motion: motion.value,
    masses: played.movement.masses,
    laid: laid.value,
    held: played.held,
    rounds: played.rounds,
    untested: played.checked.untested,
    assumed: [
      ...timed.hurried.map((statement) => ({ statement, what: { type: "duration" as const } })),
      ...played.assumed,
    ],
  });
  if (!report.success) return report;
  const errors: ReturnType<typeof failMissed> = failMissed({ staging, report: report.value });
  if (errors.length > 0) return { success: false, value: null, errors };
  return {
    success: true,
    value: { motion: motion.value, report: report.value },
    ...(read.warnings === undefined ? {} : { warnings: read.warnings }),
  };
}

/** The motion before anything was corrected, or `null` where nothing states one. */
function writeLaid(timed: ITimed, movement: IMovement): IAutoMovieStagingResult<IAutoMovieStagedMotion | null> {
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
): IAutoMovieStagingResult<IAutoMovieStagedMotion> {
  return locateFindings(
    staging,
    staging.statements,
    passes.writeMotion(`${staging.staging.id}${part}`, { staging, schedule, pieces, masses, loose: [], events: [] }),
  );
}
