import type {
  IAutoMovieResolvedDecision,
  IAutoMovieStagingResult,
  IAutoMovieStagingRidingSupport,
} from "@automovie/interface";

import { AutoMovieKinematicsFindingPlacing } from "../../services/AutoMovieKinematicsFindingPlacing";
import type { AutoMovieKinematicsMotionDemand } from "../../services/AutoMovieKinematicsMotionDemand";
import { AutoMovieKinematicsMovementWriting } from "../../services/AutoMovieKinematicsMovementWriting";
import { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import type { IPlayedLegs } from "./IPlayedLegs";
import type { IPlayedStaging } from "./IPlayedStaging";
import { playLeg } from "./playLeg";
import { playLegs } from "./playLegs";
import type { resolveDemand } from "./resolveDemand";
import { retainPlay } from "./retainPlay";

/**
 * Play a staging from one decision to the next and write its motion, deferring
 * full staging report generation until requested.
 *
 * A demand for selected outputs is traced once for each leg and goes with its reading, so whoever
 * solves or folds the movement knows what is read of it.
 * Leg execution and motion output are capped at its `horizon` upfront.
 *
 * @param previous Another edition of the staging, asked in the same way. None, all is played.
 */
export function playStagingMotion(
  services: AutoMovieKinematicsStepPlaying.IPasses,
  read: (
    decided: readonly IAutoMovieResolvedDecision[],
  ) => IAutoMovieStagingResult<
    AutoMovieKinematicsStepPlaying.ILegRead,
    AutoMovieKinematicsStepPlaying.ILegRead | null
  >,
  resolved: Pick<resolveDemand.IResolved, "horizon" | "point" | "pointOnly" | "trace">,
  previous: IPlayedStaging | null,
  ridingSupports?: readonly IAutoMovieStagingRidingSupport[],
): IAutoMovieStagingResult<
  IPlayedStaging,
  {
    readonly reading: AutoMovieKinematicsStepPlaying.ILegRead | null;
    readonly prefix?: IPlayedStaging;
  }
> {
  const findings: AutoMovieKinematicsStepPlaying.IFinding[] = [];
  const passes: AutoMovieKinematicsStepPlaying.IPasses = {
    ...services,
    ...(resolved.point && { requestedSecond: resolved.point.second }),
    tell: (finding) => findings.push(finding),
  };
  const whole: IAutoMovieStagingResult<IPlayedLegs, IPlayedLegs.IFailed> = playLegs({
    passes,
    read,
    edition: previous?.legs ?? [],
    ...(previous?.flights && { flights: previous.flights }),
    horizon: resolved.horizon,
    point: resolved.point,
    pointOnly: resolved.pointOnly,
    play: (asked, seen, plan) => {
      const demand: AutoMovieKinematicsMotionDemand.IDemand | null = resolved.trace(
        asked.staging,
        asked.reads,
        undefined,
        undefined,
        plan,
      );
      const withDemand = demand === null ? asked : { ...asked, demand };
      return playLeg(
        ridingSupports?.length
          ? { ...withDemand, ridingSupports }
          : withDemand,
        seen,
        ridingSupports?.length ? null : previous,
        resolved.trace,
        true,
        plan,
      );
    },
    write: (timed, movement, loose, end, ties, point) =>
      AutoMovieKinematicsMovementWriting.write(timed, movement, {
        name: timed.staging.staging.id,
        ...(ties && { ties }),
        loose,
        ...(end === undefined ? {} : { end }),
        ...(point === undefined ? {} : { point }),
      }),
    draft: (timed, movement, loose, end) =>
      AutoMovieKinematicsMovementWriting.write(timed, movement, {
        name: null,
        loose,
        ...(end === undefined ? {} : { end }),
      }),
  });
  if (!whole.success) {
    const { reading, prefix } = whole.value;
    const locateStaging = reading?.staging ?? prefix?.timed.staging;
    const locatedCaptured = locateStaging
      ? findings.map((finding) => ({
          ...finding,
          segments: AutoMovieKinematicsStagingReading.locate({
            staging: locateStaging,
            segments: finding.segments,
          }),
        }))
      : findings;
    let prefixStaging: IPlayedStaging | undefined;
    const allFindings: AutoMovieKinematicsStepPlaying.IFinding[] = [
      ...AutoMovieKinematicsFindingPlacing.read(whole),
      ...locatedCaptured,
    ];
    if (prefix !== undefined) {
      const prefixTimed: AutoMovieKinematicsStepPlaying.ITimed = {
        ...prefix.timed,
        passes,
      };
      const strutFindings = AutoMovieKinematicsMovementWriting.measureStruts(
        prefixTimed,
        prefix.played.movement,
        prefix.motion,
      ).map((finding) => ({
        ...finding,
        segments: AutoMovieKinematicsStagingReading.locate({
          staging: prefixTimed.staging,
          segments: finding.segments,
        }),
      }));
      allFindings.push(...strutFindings);
      const distinctPrefix = AutoMovieKinematicsFindingPlacing.distinct([
        ...prefix.findings,
        ...locatedCaptured,
        ...strutFindings,
      ]);
      const retained = retainPlay(prefix);
      prefixStaging = {
        motion: prefix.motion,
        timed: { staging: prefixTimed.staging, schedule: prefixTimed.schedule },
        findings: distinctPrefix,
        reportBasis: {
          type: "played",
          timed: prefixTimed,
          played: retained.played,
          measured: prefix.measured,
          missedEvents: prefix.missedEvents,
          loose: prefix.loose,
        },
        legs: retained.legs,
        flights: prefix.flights,
      };
    }
    const distinct = AutoMovieKinematicsFindingPlacing.distinct(allFindings);
    const errors = distinct.filter(({ severity }) => severity === "error");
    const warnings = distinct.filter(({ severity }) => severity !== "error");
    return {
      success: false,
      value: { reading, ...(prefixStaging !== undefined && { prefix: prefixStaging }) },
      errors,
      ...(warnings.length > 0 && { warnings }),
    };
  }
  const { played, motion, measured, loose } = whole.value;
  const timed: AutoMovieKinematicsStepPlaying.ITimed = {
    ...whole.value.timed,
    passes,
  };
  const { staging, schedule } = timed;
  findings.push(
    ...AutoMovieKinematicsMovementWriting.measureStruts(timed, played.movement, motion),
  );
  const retained = retainPlay(whole.value);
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
        played: retained.played,
        measured,
        missedEvents: whole.value.missedEvents,
        loose,
      },
      legs: retained.legs,
      flights: whole.value.flights,
    },
  };
}
