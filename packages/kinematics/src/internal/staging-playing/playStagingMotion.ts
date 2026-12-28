import type {
  IAutoMovieResolvedDecision,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionDemand } from "../../services/AutoMovieKinematicsMotionDemand";
import { AutoMovieKinematicsMovementWriting } from "../../services/AutoMovieKinematicsMovementWriting";
import { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import type { IEditionLeg } from "./IEditionLeg";
import type { IPlayedLegs } from "./IPlayedLegs";
import type { IPlayedStaging } from "./IPlayedStaging";
import { playLeg } from "./playLeg";
import { playLegs } from "./playLegs";
import type { resolveDemand } from "./resolveDemand";

/**
 * Play a staging from one decision to the next and write its motion, deferring
 * full staging report generation until requested.
 *
 * A demand for selected outputs is traced once for each leg and goes with its reading, so whoever
 * solves or folds the movement knows what is read of it.
 * Leg execution and motion output are capped at its `horizon` upfront.
 *
 * @param edition The legs of another edition of the staging, asked in the same way. None, all is played.
 */
export function playStagingMotion(
  services: AutoMovieKinematicsStepPlaying.IPasses,
  read: (
    decided: readonly IAutoMovieResolvedDecision[],
  ) => IAutoMovieStagingResult<
    AutoMovieKinematicsStepPlaying.ILegRead,
    AutoMovieKinematicsStepPlaying.ILegRead | null
  >,
  resolved: Pick<resolveDemand.IResolved, "horizon" | "trace">,
  edition: readonly IEditionLeg[],
): IAutoMovieStagingResult<
  IPlayedStaging,
  AutoMovieKinematicsStepPlaying.ILegRead | null
> {
  const findings: AutoMovieKinematicsStepPlaying.IFinding[] = [];
  const passes: AutoMovieKinematicsStepPlaying.IPasses = {
    ...services,
    tell: (finding) => findings.push(finding),
  };
  const whole: IAutoMovieStagingResult<
    IPlayedLegs,
    AutoMovieKinematicsStepPlaying.ILegRead | null
  > = playLegs({
    passes,
    read,
    edition,
    horizon: resolved.horizon,
    play: (asked, seen) => {
      const demand: AutoMovieKinematicsMotionDemand.IDemand | null = resolved.trace(
        asked.staging,
        asked.reads,
      );
      return playLeg(demand === null ? asked : { ...asked, demand }, seen);
    },
    write: (timed, movement, loose, end, ties) =>
      AutoMovieKinematicsMovementWriting.write(timed, movement, {
        name: timed.staging.staging.id,
        ...(ties && { ties }),
        loose,
        ...(end === undefined ? {} : { end }),
      }),
    draft: (timed, movement, loose, end) =>
      AutoMovieKinematicsMovementWriting.write(timed, movement, {
        name: null,
        loose,
        ...(end === undefined ? {} : { end }),
      }),
  });
  if (!whole.success) return whole;
  const { played, motion, measured, loose, legs } = whole.value;
  const timed: AutoMovieKinematicsStepPlaying.ITimed = {
    ...whole.value.timed,
    passes,
  };
  const { staging, schedule } = timed;
  findings.push(
    ...AutoMovieKinematicsMovementWriting.measureStruts(timed, played.movement),
  );
  return {
    success: true,
    value: {
      motion,
      timed: { staging, schedule },
      findings: [
        ...whole.value.findings,
        ...findings.map((finding) => ({
          ...finding,
          segments: AutoMovieKinematicsStagingReading.locate({
            staging,
            segments: finding.segments,
          }),
        })),
      ],
      reportBasis: {
        type: "played",
        timed,
        played,
        measured,
        missedEvents: whole.value.missedEvents,
        loose,
      },
      legs,
    },
  };
}
