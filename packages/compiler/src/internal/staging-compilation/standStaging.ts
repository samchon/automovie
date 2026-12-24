import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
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
import { placeStarts } from "./placeStarts";
import { settleMoments } from "./settleMoments";
import { stagingFinding } from "./stagingFinding";
import { standAtOrigin } from "./standAtOrigin";
import { standCurve } from "./standCurve";
import { stiffLoose } from "./stiffLoose";

/**
 * Let every body of a staging stand where it begins, for its whole time.
 *
 * It is what is left when no movement came out although every statement was left out. It asks
 * only for what always has an answer, and does without each part that gives none, so there is
 * a motion in every case.
 *
 * @param staging The staging as it was tried last, with nothing left that asks for something.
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
      reason: "No movement came out, also without the statements that stood in its way. Every body stands where it begins.",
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

  const starts: IAutoMovieStagingResult<IAutoMovieResolvedPose> = placeStarts({
    passes,
    staging: settled,
  });
  if (!starts.success) findings.push(...starts.errors);
  const pieces: readonly IAutoMovieResolvedPieces[] = settled.bodies.flatMap(
    ({ from, to, start }, body): readonly IAutoMovieResolvedPieces[] => {
      if (from === to) return [];
      const interval: IAutoMovieMotionInterval = {
        start: seconds[from]!,
        end: seconds[to]!,
      };
      const placed: IAutoMovieResolvedPose.IBody | undefined = starts.success
        ? starts.value.bodies.find((one) => one.body === body)
        : undefined;
      const origin: IAutoMovieResolvedPose.IBody = standAtOrigin(settled, body);
      const { root, values } = placed ?? (start === null ? origin : { root: start.place, values: start.values });
      const { position, rotation } = root;
      return [
        {
          body,
          interval,
          holder: -1,
          place: standCurve(
            "place",
            [position.x, position.y, position.z],
            interval,
          ),
          attitude: standCurve(
            "attitude",
            [rotation.x, rotation.y, rotation.z, rotation.w],
            interval,
          ),
          coordinates: Array.from(values, () => null),
          still: values,
        },
      ];
    },
  );

  const written: IAutoMovieStagingResult<IAutoMovieStagedMotion, IAutoMovieStagedMotion> = locateFindings(
    settled,
    settled.statements,
    passes.writeMotion(`${id}/standing`, {
      staging: settled,
      schedule,
      pieces,
      masses: [],
      loose: stiffLoose(settled, schedule),
      events: [],
    }),
  );
  const motion: IAutoMovieStagedMotion = written.value;
  if (!written.success) findings.push(...written.errors);
  const report: IAutoMovieStagingResult<IAutoMovieStagingReport> = passes.reportStaging(
    `${id}/standing`,
    {
      staging: settled,
      schedule,
      motion,
      masses: [],
      laid: null,
      held: [],
      rounds: [],
      untested: [],
      assumed: [],
    },
  );
  if (!report.success) findings.push(...report.errors);
  return {
    compilation: {
      motion,
      report: report.success ? report.value : untestedReport(settled, motion),
    },
    findings,
  };
}

/** A report that says of every statement that nobody looked at it. */
function untestedReport(
  staging: IAutoMovieResolvedStaging,
  motion: IAutoMovieStagedMotion,
): IAutoMovieStagingReport {
  return {
    type: "staging-report",
    staging: staging.staging.id,
    motion: motion.digest,
    asked: staging.staging.report ?? [],
    statements: staging.statements.map(({ address, location }) => ({
      statement: address,
      location,
      answers: [
        {
          interval: motion.interval,
          part: null,
          outcome: { type: "untested", missing: "a movement of this staging" },
          worst: null,
        },
      ],
      unread: [],
      assumed: [],
      removed: null,
    })),
    corrections: staging.staging.report?.includes("corrections") ? [] : null,
    limits: [],
    pairs: [],
    comfort: staging.staging.report?.includes("comfort") ? [] : null,
    rounds: [],
  };
}
