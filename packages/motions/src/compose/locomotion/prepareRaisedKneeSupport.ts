import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

import { HUMAN_BODY_FIT_TOLERANCE } from "../../internal/body-fit/HUMAN_BODY_FIT_TOLERANCE";
import { HUMAN_FIT_VARIABLES_BODY } from "../../posture/internal/HUMAN_FIT_VARIABLES_BODY";
import type { IHumanBodyFitMeritEvaluation } from "../../internal/body-fit/IHumanBodyFitMeritEvaluation";
import type { IHumanBodyFitMeritMerit } from "../../internal/body-fit/IHumanBodyFitMeritMerit";
import { prepareHumanBodyFitFit } from "../../internal/body-fit/prepareHumanBodyFitFit";
import { prepareHumanFitVariablesVector } from "../../posture/internal/prepareHumanFitVariablesVector";

/*
 * Construct a diagonal support tripod before closing the remaining hand. The
 * intermediate poses only initialize the static solver. The original posed
 * body's complete floor, contact and collision rows admit the returned key.
 */
export function prepareRaisedKneeSupport(
  body: IAutoMovieMotionHumanBody,
): (
  preferred: IAutoMovieMotionHumanPosture,
  from: IAutoMovieMotionHumanPosture,
  contacts: readonly IAutoMovieMotionHumanSupport.IContact[],
  holding: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
  bearing: readonly RegExp[],
  merit: IHumanBodyFitMeritMerit,
) => Candidate {
  const lower: ReturnType<typeof prepareHumanBodyFitFit> =
    prepareHumanBodyFitFit({
      body,
      variables: HUMAN_FIT_VARIABLES_BODY.filter(
        (v: IAutoMovieMotionHumanJacobian.IVariable): boolean =>
          v.kind !== "angle" || /Leg|Foot|Toes/.test(v.bone),
      ),
    });
  function prepareTripod(
    side: AutoMovieHumanSide,
  ): ReturnType<typeof prepareHumanBodyFitFit> {
    return prepareHumanBodyFitFit({
      body,
      variables: HUMAN_FIT_VARIABLES_BODY.filter(
        (v: IAutoMovieMotionHumanJacobian.IVariable): boolean =>
          v.kind !== "angle" ||
          (v.bone !== "head" &&
            v.bone !== "neck" &&
            !(v.bone.startsWith(side) && /Arm|Hand/.test(v.bone))),
      ),
    });
  }
  const leftTripod: ReturnType<typeof prepareHumanBodyFitFit> =
    prepareTripod("left");
  const rightTripod: ReturnType<typeof prepareHumanBodyFitFit> =
    prepareTripod("right");
  const whole: ReturnType<typeof prepareHumanBodyFitFit> =
    prepareHumanBodyFitFit({ body });
  const supportHeight: ReturnType<typeof prepareSupportHeight> =
    prepareSupportHeight();
  return (preferred, from, contacts, holding, bearing, merit) => {
    if (contacts.length !== 4) return undefined;
    const {
      knee,
      leftFoot,
      rightFoot,
      leftHand,
      rightHand,
    }: ITripod = tripodOf(contacts, holding);
    if (
      knee === undefined ||
      leftHand === undefined ||
      rightHand === undefined ||
      (knee.left ? rightFoot : leftFoot) === undefined
    )
      return undefined;
    if (
      knee.target.goal.y <= 0 ||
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
    const legs: IAutoMovieMotionHumanPosture = lower({
      posture: preferred,
      start: from,
      targets: base,
      bearing,
    }).posture;
    const diagonal: IAutoMovieMotionHumanPosture = (
      knee.left ? leftTripod : rightTripod
    )({
      posture: legs,
      start: legs,
      targets: [...base, knee.left ? rightHand : leftHand],
      bearing,
    }).posture;
    const complete: IAutoMovieMotionHumanPosture = whole({
      posture: preferred,
      start: diagonal,
      targets: holding,
      bearing,
    }).posture;
    return supportHeight(complete, holding, merit);
  };
}

type Candidate = IAutoMovieMotionHumanPosture | undefined;

/*
 * The targets of a stance's knee, feet and hands, the first of each.
 */
interface ITripod {
  knee?: IKnee;
  leftFoot?: IAutoMovieMotionHumanBodyFitTypes.ITarget;
  rightFoot?: IAutoMovieMotionHumanBodyFitTypes.ITarget;
  leftHand?: IAutoMovieMotionHumanBodyFitTypes.ITarget;
  rightHand?: IAutoMovieMotionHumanBodyFitTypes.ITarget;
}

interface IKnee {
  left: boolean;
  target: IAutoMovieMotionHumanBodyFitTypes.ITarget;
}

/*
 * A stance's targets by its contacts' parts.
 */
function tripodOf(
  contacts: readonly IAutoMovieMotionHumanSupport.IContact[],
  holding: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
): ITripod {
  const out: ITripod = {};
  contacts.forEach(
    (
      { part }: IAutoMovieMotionHumanSupport.IContact,
      i: number,
    ): void => {
      const target: IAutoMovieMotionHumanBodyFitTypes.ITarget = holding[i]!;
      if (part === "leftKnee" || part === "rightKnee")
        out.knee = out.knee ?? { left: part === "leftKnee", target };
      else if (part === "leftFoot") out.leftFoot = out.leftFoot ?? target;
      else if (part === "rightFoot") out.rightFoot = out.rightFoot ?? target;
      else if (part === "leftHand") out.leftHand = out.leftHand ?? target;
      else if (part === "rightHand") out.rightHand = out.rightHand ?? target;
    },
  );
  return out;
}

/*
 * Every world-height row changes by the same signed rigid translation. A common
 * vertical placement preserves angles, self-distances and the identity of the
 * lowest support on each part. Check the complete translated pose.
 */
function prepareSupportHeight(): (
  pose: IAutoMovieMotionHumanPosture,
  targets: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
  merit: IHumanBodyFitMeritMerit,
) => Candidate {
  const vector: ReturnType<typeof prepareHumanFitVariablesVector> =
    prepareHumanFitVariablesVector(HUMAN_FIT_VARIABLES_BODY);
  return (pose, targets, merit) => {
    const reading: IHumanBodyFitMeritEvaluation = merit.evaluate(vector(pose));
    if (merit.holds(reading.misses)) return pose;
    const tolerance: number = HUMAN_BODY_FIT_TOLERANCE;
    let low: number = -Infinity;
    let high: number = Infinity;
    for (const h of reading.r.heights) low = Math.max(low, -tolerance - h);
    for (const i of reading.touching)
      high = Math.min(high, tolerance - reading.r.heights[i]!);
    for (const [i, target] of targets.entries()) {
      if (
        target.axes !== undefined &&
        !target.axes.some((axis: "x" | "y" | "z"): boolean => axis === "y")
      )
        continue;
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
    return merit.holds(merit.evaluate(vector(moved)).misses)
      ? moved
      : undefined;
  };
}
