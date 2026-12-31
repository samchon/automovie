import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedMotion,
  IAutoMovieStagingReport,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsFindingPlacing } from "../../services/AutoMovieKinematicsFindingPlacing";
import type { AutoMovieKinematicsLooseStopping } from "../../services/AutoMovieKinematicsLooseStopping";
import { AutoMovieKinematicsMovementWriting } from "../../services/AutoMovieKinematicsMovementWriting";
import type { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import type { IMadeMovement } from "../leg-solving/IMadeMovement";
import { bindWeights } from "../leg-solving/bindWeights";
import { locateDeclared } from "../staging-reading/locateDeclared";
import type { IPlayedStaging } from "./IPlayedStaging";
import { isLaidMotion } from "./isLaidMotion";
import { tellMissed } from "./tellMissed";

/**
 * Materialize the full staging report lazily from a played staging, skipping
 * `writeLaid` unless requested by a report, an assumed fade or a stated rate,
 * and forwarding `reads` so `reportStaging` avoids recomputing statement reads.
 */
export function reportPlayed(
  services: AutoMovieKinematicsStepPlaying.IPasses,
  playedStaging: IPlayedStaging,
): {
  readonly report: IAutoMovieStagingReport;
  readonly findings: readonly AutoMovieKinematicsStepPlaying.IFinding[];
} {
  const { motion, reportBasis } = playedStaging;
  if (reportBasis.type === "standing") {
    const { staging, schedule } = reportBasis;
    const report: IAutoMovieStagingResult<IAutoMovieStagingReport> = services.reportStaging(
      `${staging.staging.id}/standing`,
      {
        staging,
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
    const rawFindings: readonly AutoMovieKinematicsStepPlaying.IFinding[] = report.success
      ? [...tellMissed({ staging, report: report.value }), ...(report.warnings ?? [])]
      : [...report.errors, ...(report.warnings ?? [])];
    const locate = locateDeclared.prepare(staging.leftOut ?? []);
    const located: readonly AutoMovieKinematicsStepPlaying.IFinding[] = rawFindings.map(
      (finding) => ({
        ...finding,
        segments: locate(finding.segments),
      }),
    );
    return {
      report: report.success
        ? report.value
        : AutoMovieKinematicsStepPlaying.untested(staging, motion),
      findings: located,
    };
  }

  const findings: AutoMovieKinematicsStepPlaying.IFinding[] = [];
  const passes: AutoMovieKinematicsStepPlaying.IPasses = {
    ...services,
    ...bindWeights(services),
    tell: (finding) => findings.push(finding),
  };
  const { played, measured, loose } = reportBasis;
  const timed: AutoMovieKinematicsStepPlaying.ITimed = {
    ...reportBasis.timed,
    passes,
  };
  const { staging, schedule } = timed;

  const isLaid: boolean = isLaidMotion(played.movement, loose);
  const { bare, stops }: ReturnType<typeof writeLaid> = isLaid
    ? { bare: { success: true, value: motion }, stops: played.movement.made?.beforeStops }
    : needsLaid(timed, played.movement, loose)
      ? writeLaid(timed, played.movement)
      : { bare: { success: true, value: staging.statements.some(statesRate) ? motion : null } };
  findings.push(...AutoMovieKinematicsFindingPlacing.read(bare));
  const ways: ReturnType<typeof AutoMovieKinematicsStepPlaying.ways> = AutoMovieKinematicsStepPlaying.ways(
    timed,
    played.movement,
  );
  findings.push(...AutoMovieKinematicsFindingPlacing.read(ways));

  const reportProps: AutoMovieKinematicsStagingReporting.IProps & {
    readonly reads: IAutoMovieResolvedReads;
  } = {
    staging,
    schedule,
    motion,
    reads: timed.reads,
    masses: played.movement.masses,
    laid: bare.value,
    tracks: played.tracks,
    added: {
      parts: played.movement.added.parts,
      frames: listAddedFrames(played.movement),
    },
    ...(stops?.size && staging.staging.report?.includes("removed") && {
      unstopped: [...stops].flatMap(([body, curves]) =>
        [...curves].map(([coordinate, curve]) => ({ body, coordinate, curve }))),
    }),
    wanted: [
      ...(ways.success ? ways.value : []),
      ...played.movement.moved.flatMap(({ wanted }) => wanted),
    ],
    held: played.held,
    rounds: played.rounds,
    measured,
    missedEvents: reportBasis.missedEvents,
    ranges: played.checked.ranges,
    untested: played.checked.untested,
    violations: played.checked.violations,
    assumed: [
      ...timed.hurried.map((statement) => ({
        statement,
        what: { type: "duration" as const },
      })),
      ...played.assumed,
    ],
  };
  const report: IAutoMovieStagingResult<IAutoMovieStagingReport> = passes.reportStaging(
    staging.staging.id,
    reportProps,
  );
  findings.push(
    ...(report.success
      ? [...tellMissed({ staging, report: report.value }), ...(report.warnings ?? [])]
      : [...report.errors, ...(report.warnings ?? [])]),
  );
  const result: IAutoMovieStagingReport = report.success
    ? report.value
    : AutoMovieKinematicsStepPlaying.untested(staging, motion);
  const simulated = loose.flatMap((run) =>
    (run.simulated ?? []).map(({ body, part, interval }) => ({
      body: staging.bodies[body]!.id,
      part,
      interval,
    })),
  );
  const locate = locateDeclared.prepare(staging.leftOut ?? []);
  return {
    report: simulated.length ? { ...result, simulated } : result,
    findings: findings.map((finding) => ({
      ...finding,
      segments: locate(finding.segments),
    })),
  };
}

/** What the additions ask of frames, each with the speed in it by which its frame swings on. */
function listAddedFrames(
  { added, moved }: AutoMovieKinematicsStepPlaying.IMovement,
): AutoMovieKinematicsStepPlaying.IMovement["added"]["frames"] {
  type Target = typeof moved[number]["targets"][number];
  let byStatement: Map<number, Map<number, Target>> | undefined;
  return added.frames.flatMap((one) => {
    if (one.moving === undefined) return [one];
    if (!byStatement) {
      byStatement = new Map();
      for (const { targets } of moved)
        for (const item of targets) {
          let own = byStatement.get(item.statement);
          if (!own) byStatement.set(item.statement, (own = new Map()));
          if (!own.has(item.target)) own.set(item.target, item);
        }
    }
    const { addition, target } = one;
    const found = byStatement.get(addition)?.get(target);
    return found === undefined
      ? []
      : [{ addition, target, move: found.move, turn: found.turn }];
  });
}

/**
 * Whether a statement states how fast a coordinate changes. Where it would then stand is known from the
 * motion before the corrections alone. A path of a frame is compared with its own way.
 */
function statesRate({ statement }: IAutoMovieResolvedStatement): boolean {
  return statement.type === "path" && statement.course.type === "rate";
}

/**
 * Which reports need the pre-correction motion.
 *
 * A base without a stated fade needs evidence of actual corrections for its growth
 * assumption, even when the caller leaves the list of corrections out of the report.
 */
function needsLaid(
  { staging, reads }: AutoMovieKinematicsStepPlaying.ITimed,
  movement: AutoMovieKinematicsStepPlaying.IMovement,
  loose: readonly AutoMovieKinematicsLooseStopping.ILooseRun[],
): boolean {
  if (
    (staging.staging.report ?? []).some(
      (part) => part === "corrections" || part === "comfort" || part === "removed",
    )
  )
    return true;
  const altered: Set<number> = new Set([
    ...movement.corrections.map(({ body }) => body),
    ...movement.raised.map(({ body }) => body),
    ...loose.flatMap((run) => [
      ...run.pieces.map(({ body }) => body),
      ...run.loose.map(({ body }) => body),
    ]),
  ]);
  if (altered.size === 0) return false;
  for (let index: number = 0; index < staging.statements.length; ++index) {
    const resolved: IAutoMovieResolvedStatement = staging.statements[index]!;
    if (resolved.statement.type === "base" &&
        resolved.statement.correction?.fade === undefined &&
        altered.has(resolved.bodies[0]!))
      return true;
    if (!statesRate(resolved)) continue;
    const read = reads.statements[index];
    if (read === undefined) return true;
    for (const body of read.changes) if (altered.has(body)) return true;
    for (const body of read.carried) if (altered.has(body)) return true;
    for (const unknown of read.unknowns)
      if (altered.has(unknown.body)) return true;
  }
  return false;
}

/**
 * The motion before anything was corrected, or `null` where nothing states one, with the curves
 * of the joints that stopped at the end of their range in it.
 */
function writeLaid(
  timed: AutoMovieKinematicsStepPlaying.ITimed,
  movement: AutoMovieKinematicsStepPlaying.IMovement,
): {
  readonly bare: IAutoMovieStagingResult<IAutoMovieStagedMotion | null, IAutoMovieStagedMotion | null>;
  readonly stops?: IMadeMovement["beforeStops"];
} {
  const isStated: boolean =
    movement.added.statements.length > 0 ||
    timed.staging.statements.some(
      ({ statement }) => statement.type === "base" || statement.type === "path",
    );
  if (!isStated) return { bare: { success: true, value: null } };
  const bare: IAutoMovieStagingResult<AutoMovieKinematicsStepPlaying.IMovement> = AutoMovieKinematicsStepPlaying.move(
    timed,
    {
      ...movement,
      corrections: [],
      raised: [],
    },
  );
  return bare.success
    ? {
        bare: AutoMovieKinematicsMovementWriting.write(timed, bare.value, { name: null, loose: [] }),
        stops: bare.value.made?.beforeStops,
      }
    : { bare };
}
