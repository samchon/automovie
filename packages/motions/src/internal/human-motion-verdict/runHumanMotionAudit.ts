import type {
  IAutoMovieMotionHumanAudit,
  IAutoMovieMotionHumanAuditContinuity,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanAuditTangle,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import { measureHumanAuditContinuity } from "../motion-continuity-audit/measureHumanAuditContinuity";
import { HUMAN_MOTION_AUDIT_LIMITS } from "./HUMAN_MOTION_AUDIT_LIMITS";
import { readHumanAuditSampleTimes } from "../motion-audit-timing/readHumanAuditSampleTimes";
import { measureHumanAuditGroundPenetration } from "../floor-contact-audit/measureHumanAuditGroundPenetration";
import { measureHumanAuditPlantedTravel } from "../floor-contact-audit/measureHumanAuditPlantedTravel";
import { measureHumanAuditBalance } from "../support-balance-audit/measureHumanAuditBalance";
import { measure as autoMovieMotionHumanAuditTangleMeasure } from "../collider-audit/auto-movie-motion-human-audit-tangle/measure";

/** Evaluate shared grid bones once before applying the selected bounds. */
export function runHumanMotionAudit(
  source: IAutoMovieMotionHumanAuditMotion,
  subject: string,
  body: IAutoMovieMotionHumanBody,
  options: IAutoMovieMotionHumanAudit.IOptions = {},
): IAutoMovieMotionHumanAudit.IReport {
  const rate: number = options.rate ?? 24;
  const motion: IAutoMovieMotionHumanAuditMotion = prepareFrames(
    source,
    subject,
    rate,
  );
  const limits: IAutoMovieMotionHumanAudit.ILimits = {
    ...HUMAN_MOTION_AUDIT_LIMITS,
    ...options.limits,
  };
  const measures: IAutoMovieMotionHumanAudit.IReport["measures"] = {};
  let pairs: IAutoMovieMotionHumanAuditTangle.IPair[] = [];
  if (limits.tangle !== null) {
    const tangle: IAutoMovieMotionHumanAuditTangle.IResult =
      autoMovieMotionHumanAuditTangleMeasure(motion, subject, body, rate);
    measures.tangle = tangle.worst;
    pairs = tangle.pairs;
  }
  if (limits.floor !== null)
    measures.floor = measureHumanAuditGroundPenetration(
      motion,
      subject,
      body,
      rate,
    );
  if (limits.slip !== null)
    measures.slip = measureHumanAuditPlantedTravel(
      "slip",
      motion,
      subject,
      body,
      rate,
    );
  if (limits.lift !== null)
    measures.lift = measureHumanAuditPlantedTravel(
      "lift",
      motion,
      subject,
      body,
      rate,
    );
  if (
    limits.jump !== null ||
    limits.reversal !== null ||
    limits.speed !== null
  ) {
    const continuity: IAutoMovieMotionHumanAuditContinuity.IResult =
      measureHumanAuditContinuity(
        motion,
        subject,
        rate,
        limits.jump ?? HUMAN_MOTION_AUDIT_LIMITS.jump,
        limits.reversal ?? HUMAN_MOTION_AUDIT_LIMITS.reversal,
      );
    if (limits.jump !== null) measures.jump = continuity.jump;
    if (limits.reversal !== null) measures.reversal = continuity.reversal;
    if (limits.speed !== null) measures.speed = continuity.speed;
  }
  if (limits.balance !== null)
    measures.balance = measureHumanAuditBalance(
      motion,
      subject,
      body,
      rate,
    );
  const findings: IAutoMovieMotionHumanAudit.IFinding[] = [];
  for (const [check, measure, limit] of [
    ["tangle", measures.tangle, limits.tangle],
    ["floor", measures.floor, limits.floor],
    ["slip", measures.slip, limits.slip],
    ["lift", measures.lift, limits.lift],
    ["jump", measures.jump, limits.jump],
    ["reversal", measures.reversal, limits.reversal],
    ["speed", measures.speed, limits.speed],
    ["balance", measures.balance, limits.balance],
  ] as const)
    if (
      measure !== undefined &&
      limit !== null &&
      measure.value > limit + 1e-9
    )
      findings.push({ check, limit, ...measure });
  return { measures, pairs, findings };
}

/** Reuse displayed bones on the shared sample grid and read off-grid times directly. */
function prepareFrames(
  source: IAutoMovieMotionHumanAuditMotion,
  subject: string,
  rate: number,
): IAutoMovieMotionHumanAuditMotion {
  const times: readonly number[] = readHumanAuditSampleTimes(
    0,
    source.end,
    rate,
  );
  const own: (t: number) => IAutoMovieResolvedBones = source.bones(subject);
  const frames: readonly IAutoMovieResolvedBones[] = times.map(
    (t: number): IAutoMovieResolvedBones => own(t),
  );
  return {
    end: source.end,
    segments: source.segments.bind(source),
    ...(source.support === undefined
      ? {}
      : { support: source.support.bind(source) }),
    ...(source.water === undefined ? {} : { water: source.water.bind(source) }),
    bones: (who: string): ((t: number) => IAutoMovieResolvedBones) => {
      if (who !== subject) return source.bones(who);
      return (t: number): IAutoMovieResolvedBones => {
        // An instant of the grid is its place in it.
        const place: number = t === source.end ? times.length - 1 : Math.round(t * rate);
        return times[place] === t ? frames[place]! : own(t);
      };
    },
  };
}
