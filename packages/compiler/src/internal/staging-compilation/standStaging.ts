import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedMotion,
  IAutoMovieStagingReport,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import {
  AutoMovieKinematicsFindingPlacing,
  AutoMovieKinematicsLooseStopping,
  AutoMovieKinematicsMovementWriting,
  AutoMovieKinematicsStepPlaying,
  AutoMovieKinematicsTimeSetting,
} from "@automovie/kinematics";

/**
 * Let every body of a staging stand where it begins, for its whole time.
 *
 * It is what is left when a staging got no seconds, no order or no reading, so that nothing of it
 * could be played. It asks only for what always has an answer, and does without each part that gives
 * none, so there is a motion in every case.
 *
 * @param staging The staging as it was read last.
 */
export function standStaging(
  passes: AutoMovieKinematicsStepPlaying.IPasses,
  staging: IAutoMovieResolvedStaging,
): AutoMovieKinematicsStepPlaying.IDrawn {
  const { id, tolerance } = staging.staging;
  const findings: AutoMovieKinematicsStepPlaying.IFinding[] = [
    AutoMovieKinematicsFindingPlacing.write({
      kind: "missed",
      segments: [],
      value: null,
      expected: "A movement of this staging",
      reason: "No movement came out. Every body stands where it begins.",
      fix: "Mend what the other findings name.",
    }),
  ];
  const { seconds, missed } = passes.solveTimes(`${id}/standing`, {
    ...AutoMovieKinematicsTimeSetting.open(staging),
    durations: staging.durations,
    tolerance: tolerance.time,
    wanted: [],
  }).value;
  const settled: IAutoMovieResolvedStaging = AutoMovieKinematicsTimeSetting.settle(staging, seconds);
  const cut: ReturnType<AutoMovieKinematicsStepPlaying.IPasses["cutPhases"]> = passes.cutPhases({
    staging: settled,
    seconds,
    missed,
  });
  const schedule: IAutoMovieResolvedSchedule = cut.value;
  if (!cut.success) findings.push(...cut.errors);
  const pieces: readonly IAutoMovieResolvedPieces[] = AutoMovieKinematicsMovementWriting.stand(
    { ...passes, tell: (finding) => findings.push(finding) },
    settled,
    seconds,
  );

  const written: IAutoMovieStagingResult<
    IAutoMovieStagedMotion,
    IAutoMovieStagedMotion
  > = AutoMovieKinematicsFindingPlacing.locate(
    settled,
    settled.statements,
    passes.writeMotion(`${id}/standing`, {
      staging: settled,
      schedule,
      pieces,
      loose: AutoMovieKinematicsLooseStopping.stiffen(settled, schedule),
      events: [],
    }),
  );
  const motion: IAutoMovieStagedMotion = written.value;
  if (!written.success) findings.push(...written.errors);
  const report: IAutoMovieStagingResult<IAutoMovieStagingReport> =
    passes.reportStaging(`${id}/standing`, {
      staging: settled,
      schedule,
      motion,
      masses: [],
      laid: null,
      held: [],
      rounds: [],
      untested: [],
      assumed: [],
    });
  if (!report.success) findings.push(...report.errors);
  return {
    compilation: {
      motion,
      report: report.success ? report.value : AutoMovieKinematicsStepPlaying.untested(settled, motion),
    },
    findings,
  };
}
