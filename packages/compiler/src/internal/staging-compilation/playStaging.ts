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
import { writeMovement } from "./writeMovement";

/**
 * Work out the movement of a staging from one decision to the next, write and judge it.
 *
 * The movement is judged once, as a whole, so the report speaks of what is played.
 *
 * A motion that could be written is played, also with a fault in it, and the fault is told. A
 * failure names what could not be played, and its caller leaves that out. What the staging would
 * be without its corrections is only told in the report, so nothing is left out for it.
 *
 * @param read Reads the staging with what is decided, without what is left out of it.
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
  const { staging, schedule, reads } = timed;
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
  if (!report.success) return { ...report, value: { staging, reads } };
  findings.push(...tellMissed({ staging, report: report.value }));
  return {
    success: true,
    value: {
      compilation: { motion, report: report.value },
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
