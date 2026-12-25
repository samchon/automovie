import type {
  IAutoMovieResolvedDecision,
  IAutoMovieStagedMotion,
  IAutoMovieStagingReport,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import {
  AutoMovieKinematicsFindingPlacing,
  AutoMovieKinematicsMovementWriting,
  AutoMovieKinematicsStagingReading,
  AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";

import type { IPlayedLegs } from "./IPlayedLegs";
import { playLeg } from "./playLeg";
import { playLegs } from "./playLegs";
import { tellMissed } from "./tellMissed";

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
  services: AutoMovieKinematicsStepPlaying.IPasses,
  read: (
    decided: readonly IAutoMovieResolvedDecision[],
  ) => IAutoMovieStagingResult<AutoMovieKinematicsStepPlaying.ILegRead, AutoMovieKinematicsStepPlaying.ILegRead | null>,
): IAutoMovieStagingResult<AutoMovieKinematicsStepPlaying.IDrawn, AutoMovieKinematicsStepPlaying.ILegRead | null> {
  const findings: AutoMovieKinematicsStepPlaying.IFinding[] = [];
  const passes: AutoMovieKinematicsStepPlaying.IPasses = {
    ...services,
    tell: (finding) => findings.push(finding),
  };
  const legs: IAutoMovieStagingResult<IPlayedLegs, AutoMovieKinematicsStepPlaying.ILegRead | null> = playLegs({
    passes,
    read,
    play: playLeg,
    write: (timed, movement, loose) =>
      AutoMovieKinematicsMovementWriting.write(timed, movement, { name: timed.staging.staging.id, loose }),
    draft: (timed, movement, loose, end) =>
      AutoMovieKinematicsMovementWriting.write(timed, movement, {
        name: null,
        loose,
        ...(end === undefined ? {} : { end }),
      }),
  });
  if (!legs.success) return legs;
  const { played, motion, measured, loose } = legs.value;
  const timed: AutoMovieKinematicsStepPlaying.ITimed = { ...legs.value.timed, passes };
  const { staging, schedule } = timed;
  findings.push(...AutoMovieKinematicsMovementWriting.measureStruts(timed, played.movement));

  const isLaid: boolean = loose.length === 0 &&
    played.movement.corrections.length === 0 &&
    played.movement.raised.length === 0;
  const bare: ReturnType<typeof writeLaid> = isLaid
    ? { success: true, value: motion }
    : isLaidRead(staging)
      ? writeLaid(timed, played.movement)
      : { success: true, value: null };
  findings.push(...AutoMovieKinematicsFindingPlacing.read(bare));
  const report: IAutoMovieStagingResult<IAutoMovieStagingReport> = passes.reportStaging(staging.staging.id, {
    // What was left out for its times has no entry, only its finding.
    staging,
    schedule,
    motion,
    masses: played.movement.masses,
    laid: bare.value,
    tracks: played.tracks,
    added: { parts: played.movement.added.parts, frames: listAddedFrames(played.movement) },
    wanted: played.movement.moved.flatMap(({ wanted }) => wanted),
    held: played.held,
    rounds: played.rounds,
    measured,
    untested: played.checked.untested,
    violations: played.checked.violations,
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
        report: report.success ? report.value : AutoMovieKinematicsStepPlaying.untested(staging, motion),
      },
      timed: { staging, schedule },
      findings: [
        ...legs.value.findings,
        ...findings.map((finding) => ({ ...finding, segments: AutoMovieKinematicsStagingReading.locate({ staging, segments: finding.segments }) })),
      ],
    },
  };
}

/** What the additions ask of frames, each with the speed in it by which its frame swings on. */
function listAddedFrames(
  { added, moved }: AutoMovieKinematicsStepPlaying.IMovement,
): AutoMovieKinematicsStepPlaying.IMovement["added"]["frames"] {
  return added.frames.flatMap((one) => {
    if (one.moving === undefined) return [one];
    const found = moved.flatMap(({ targets }) => targets).find(
      ({ statement, target }) => statement === one.addition && target === one.target,
    );
    const { addition, target } = one;
    // Without one the frame rested, or nobody could tell how fast it moved.
    return found === undefined ? [] : [{ addition, target, move: found.move, turn: found.turn }];
  });
}

/**
 * Whether the report reads the motion before its corrections: for how far something left the way that is
 * stated for it, and for the parts that only a request asks for.
 */
function isLaidRead({ staging, statements }: AutoMovieKinematicsStepPlaying.ILegRead["staging"]): boolean {
  return statements.some(({ statement }) => statement.type === "path") ||
    (staging.report ?? []).some(
      (part) => part === "corrections" || part === "comfort" || part === "removed",
    );
}

/** The motion before anything was corrected, or `null` where nothing states one. */
function writeLaid(
  timed: AutoMovieKinematicsStepPlaying.ITimed,
  movement: AutoMovieKinematicsStepPlaying.IMovement,
): IAutoMovieStagingResult<IAutoMovieStagedMotion | null, IAutoMovieStagedMotion | null> {
  const isStated: boolean = movement.added.statements.length > 0 || timed.staging.statements.some(
    ({ statement }) => statement.type === "base" || statement.type === "path",
  );
  if (!isStated) return { success: true, value: null };
  const bare: IAutoMovieStagingResult<AutoMovieKinematicsStepPlaying.IMovement> = AutoMovieKinematicsStepPlaying.move(timed, {
    ...movement,
    corrections: [],
    raised: [],
  });
  return bare.success
    ? AutoMovieKinematicsMovementWriting.write(timed, bare.value, { name: null, loose: [] })
    : bare;
}
