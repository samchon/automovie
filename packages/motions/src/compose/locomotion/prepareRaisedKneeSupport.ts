import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

import { HUMAN_BODY_FIT_TOLERANCE } from "../../posture/internal/HUMAN_BODY_FIT_TOLERANCE";
import type { IHumanBodyFitMeritEvaluation } from "../../posture/internal/IHumanBodyFitMeritEvaluation";
import type { IHumanBodyFitMeritMerit } from "../../posture/internal/IHumanBodyFitMeritMerit";
import { humanFitVariablesVector } from "../../posture/internal/humanFitVariablesVector";
import { HUMAN_FIT_VARIABLES_BODY } from "../../posture/internal/HUMAN_FIT_VARIABLES_BODY";
import { humanBodyFitFit } from "../../posture/internal/HumanBodyFit";

/*
 * Construct a diagonal support tripod before closing the remaining hand. The
 * intermediate poses only initialize the static solver. The original posed
 * body's complete floor, contact and collision rows admit the returned key.
 */
export function prepareRaisedKneeSupport(
  body: IAutoMovieMotionHumanBody,
  preferred: IAutoMovieMotionHumanPosture,
  from: IAutoMovieMotionHumanPosture,
  contacts: readonly IAutoMovieMotionHumanSupport.IContact[],
  holding: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
  bearing: readonly RegExp[],
  merit: IHumanBodyFitMeritMerit,
): Candidate {
  const knee: IAutoMovieMotionHumanSupport.IContact | undefined = contacts.find(
    (c: IAutoMovieMotionHumanSupport.IContact): boolean =>
      c.part.endsWith("Knee"),
  );
  if (knee === undefined || contacts.length !== 4) return undefined;
  const side: AutoMovieHumanSide = knee.part === "leftKnee" ? "left" : "right";
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const chain: readonly IAutoMovieMotionHumanSupport.Part[] = [
    knee.part,
    `${other}Foot`,
    `${other}Hand`,
    `${side}Hand`,
  ];
  if (
    !chain.every(
      (part: IAutoMovieMotionHumanSupport.IContact["part"]): boolean =>
        contacts.some(
          (c: IAutoMovieMotionHumanSupport.IContact): boolean =>
            c.part === part,
        ),
    )
  )
    return undefined;
  const kneeTarget: IAutoMovieMotionHumanBodyFitTypes.ITarget =
    holding[contacts.indexOf(knee)]!;
  if (
    kneeTarget.goal.y <= 0 ||
    holding.some(
      (target: IAutoMovieMotionHumanBodyFitTypes.ITarget): boolean =>
        target.on !== undefined || target.bound !== undefined,
    )
  )
    return undefined;
  const base: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = holding.filter(
    (t: IAutoMovieMotionHumanBodyFitTypes.ITarget): boolean =>
      !t.bone.endsWith("Hand"),
  );
  const hand: IAutoMovieMotionHumanBodyFitTypes.ITarget =
    holding[
      contacts.findIndex(
        (c: IAutoMovieMotionHumanSupport.IContact): boolean =>
          c.part === `${other}Hand`,
      )
    ]!;
  const lower: IAutoMovieMotionHumanJacobian.IVariable[] =
    HUMAN_FIT_VARIABLES_BODY.filter(
      (v: IAutoMovieMotionHumanJacobian.IVariable): boolean =>
        v.kind !== "angle" || /Leg|Foot|Toes/.test(v.bone),
    );
  const tripod: IAutoMovieMotionHumanJacobian.IVariable[] =
    HUMAN_FIT_VARIABLES_BODY.filter(
      (v: IAutoMovieMotionHumanJacobian.IVariable): boolean =>
        v.kind !== "angle" ||
        (v.bone !== "head" &&
          v.bone !== "neck" &&
          !(v.bone.startsWith(side) && /Arm|Hand/.test(v.bone))),
    );
  const legs: IAutoMovieMotionHumanPosture = humanBodyFitFit({
    body,
    posture: preferred,
    start: from,
    variables: lower,
    targets: base,
    bearing,
  }).posture;
  const diagonal: IAutoMovieMotionHumanPosture = humanBodyFitFit({
    body,
    posture: legs,
    start: legs,
    variables: tripod,
    targets: [...base, hand],
    bearing,
  }).posture;
  const complete: IAutoMovieMotionHumanPosture = humanBodyFitFit({
    body,
    posture: preferred,
    start: diagonal,
    targets: holding,
    bearing,
  }).posture;
  return supportHeight(complete, holding, merit);
}

type Candidate = IAutoMovieMotionHumanPosture | undefined;

/*
 * Every world-height row changes by the same signed rigid translation. A common
 * vertical placement preserves angles, self-distances and the identity of the
 * lowest support on each part. Check the complete translated pose.
 */
function supportHeight(
  pose: IAutoMovieMotionHumanPosture,
  targets: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
  merit: IHumanBodyFitMeritMerit,
): Candidate {
  const reading: IHumanBodyFitMeritEvaluation = merit.evaluate(
    humanFitVariablesVector(HUMAN_FIT_VARIABLES_BODY, pose),
  );
  if (merit.holds(reading.misses)) return pose;
  const tolerance: number = HUMAN_BODY_FIT_TOLERANCE;
  let low: number = -Infinity;
  let high: number = Infinity;
  for (const h of reading.r.heights) low = Math.max(low, -tolerance - h);
  for (const i of reading.touching)
    high = Math.min(high, tolerance - reading.r.heights[i]!);
  for (const [i, target] of targets.entries()) {
    if (target.axes !== undefined && !target.axes.includes("y")) continue;
    const dy: number = target.goal.y - reading.r.points[i]!.y;
    low = Math.max(low, dy - tolerance);
    high = Math.min(high, dy + tolerance);
  }
  if (low > high || (low <= 0 && high >= 0)) return undefined;
  const y: number = pose.root.y + (low + high) / 2;
  const moved: IAutoMovieMotionHumanPosture = {
    ...pose,
    root: { ...pose.root, y },
  };
  return merit.holds(
    merit.evaluate(humanFitVariablesVector(HUMAN_FIT_VARIABLES_BODY, moved))
      .misses,
  )
    ? moved
    : undefined;
}
