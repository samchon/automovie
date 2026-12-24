import type {
  IAutoMovieResolvedDecision,
  IAutoMovieStagedMotion,
  IAutoMovieStagingReport,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsStagingReading } from "@automovie/kinematics";

import type { IDrawn } from "./IDrawn";
import type { ILegRead } from "./ILegRead";
import type { IMovement } from "./IMovement";
import type { IPasses } from "./IPasses";
import type { IPlayedLegs } from "./IPlayedLegs";
import type { ITimed } from "./ITimed";
import { findingsOf } from "./findingsOf";
import { measureStruts } from "./measureStruts";
import { playLeg } from "./playLeg";
import { playLegs } from "./playLegs";
import { playMovement } from "./playMovement";
import { tellMissed } from "./tellMissed";
import { untestedReport } from "./untestedReport";
import { writeMovement } from "./writeMovement";

/**
 * Work out the movement of a staging from one decision to the next, write and judge it.
 *
 * The movement is judged once, as a whole, so the report speaks of what is played.
 *
 * Whatever a part of the work cannot do is told and left out where it stands, so a staging with seconds
 * and an order has a motion. A judgement that finds no answer is told beside the motion, whose report then
 * says that nobody looked at it.
 *
 * @param read Reads the staging with what is decided.
 * @returns The motion with its findings at their places in the declaration. Beside a failure stands
 *   the reading in whose places its errors speak, or `null` without one.
 */
export function playStaging(
  services: IPasses,
  read: (
    decided: readonly IAutoMovieResolvedDecision[],
  ) => IAutoMovieStagingResult<ILegRead, ILegRead | null>,
): IAutoMovieStagingResult<IDrawn, ILegRead | null> {
  const findings: IPasses.IFinding[] = [];
  const passes: IPasses = {
    ...services,
    tell: (finding) => findings.push(finding),
  };
  const legs: IAutoMovieStagingResult<IPlayedLegs, ILegRead | null> = playLegs({
    passes,
    read,
    play: playLeg,
    write: (timed, movement, loose, end) =>
      writeMovement(timed, movement, {
        part: "",
        loose,
        ...(end === undefined ? {} : { end }),
      }),
  });
  if (!legs.success) return legs;
  const { played, motion } = legs.value;
  const timed: ITimed = { ...legs.value.timed, passes };
  const { staging, schedule } = timed;
  findings.push(...measureStruts(timed, played.movement));

  const bare: ReturnType<typeof writeLaid> = writeLaid(timed, played.movement);
  findings.push(...findingsOf(bare));
  const report: IAutoMovieStagingResult<IAutoMovieStagingReport> = passes.reportStaging(staging.staging.id, {
    // What was left out for its times has no entry, only its finding.
    staging,
    schedule,
    motion,
    masses: played.movement.masses,
    laid: bare.value,
    tracks: played.tracks,
    added: { parts: played.movement.added.parts, frames: played.movement.added.frames },
    wanted: played.movement.moved.flatMap(({ wanted }) => wanted),
    held: played.held,
    rounds: played.rounds,
    untested: played.checked.untested,
    assumed: [
      ...timed.hurried.map((statement) => ({ statement, what: { type: "duration" as const } })),
      ...played.assumed,
    ],
  });
  findings.push(
    ...(report.success
      ? tellMissed({ staging, report: report.value })
      : report.errors),
  );
  return {
    success: true,
    value: {
      compilation: {
        motion,
        report: report.success ? report.value : untestedReport(staging, motion),
      },
      timed: { staging, schedule },
      findings: [
        ...legs.value.findings,
        ...findings.map((finding) => ({ ...finding, segments: AutoMovieKinematicsStagingReading.locate({ staging, segments: finding.segments }) })),
      ],
    },
  };
}

/** The motion before anything was corrected, or `null` where nothing states one. */
function writeLaid(
  timed: ITimed,
  movement: IMovement,
): IAutoMovieStagingResult<IAutoMovieStagedMotion | null, IAutoMovieStagedMotion | null> {
  const isStated: boolean = movement.added.statements.length > 0 || timed.staging.statements.some(
    ({ statement }) => statement.type === "base" || statement.type === "path",
  );
  if (!isStated) return { success: true, value: null };
  const bare: IAutoMovieStagingResult<IMovement> = playMovement(timed, {
    ...movement,
    corrections: [],
    raised: [],
  });
  return bare.success
    ? writeMovement(timed, bare.value, { part: "/laid", loose: [] })
    : bare;
}
