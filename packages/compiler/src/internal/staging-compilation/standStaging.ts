import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedMotion,
  IAutoMovieStagingReport,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IDrawn } from "./IDrawn";
import type { IPasses } from "./IPasses";
import { locateFindings } from "./locateFindings";
import { openMoments } from "./openMoments";
import { settleMoments } from "./settleMoments";
import { stagingFinding } from "./stagingFinding";
import { standPieces } from "./standPieces";
import { stiffLoose } from "./stiffLoose";
import { untestedReport } from "./untestedReport";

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
  passes: IPasses,
  staging: IAutoMovieResolvedStaging,
): IDrawn {
  const { id, tolerance } = staging.staging;
  const findings: IPasses.IFinding[] = [
    stagingFinding({
      kind: "missed",
      segments: [],
      value: null,
      expected: "A movement of this staging",
      reason: "No movement came out. Every body stands where it begins.",
      fix: "Mend what the other findings name.",
    }),
  ];
  const { seconds, missed } = passes.solveTimes(`${id}/standing`, {
    ...openMoments(staging),
    durations: staging.durations,
    tolerance: tolerance.time,
    wanted: [],
  }).value;
  const settled: IAutoMovieResolvedStaging = settleMoments(staging, seconds);
  const cut: ReturnType<IPasses["cutPhases"]> = passes.cutPhases({
    staging: settled,
    seconds,
    missed,
  });
  const schedule: IAutoMovieResolvedSchedule = cut.value;
  if (!cut.success) findings.push(...cut.errors);
  const pieces: readonly IAutoMovieResolvedPieces[] = standPieces(
    { ...passes, tell: (finding) => findings.push(finding) },
    settled,
    seconds,
  );

  const written: IAutoMovieStagingResult<
    IAutoMovieStagedMotion,
    IAutoMovieStagedMotion
  > = locateFindings(
    settled,
    settled.statements,
    passes.writeMotion(`${id}/standing`, {
      staging: settled,
      schedule,
      pieces,
      loose: stiffLoose(settled, schedule),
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
      report: report.success ? report.value : untestedReport(settled, motion),
    },
    findings,
  };
}
