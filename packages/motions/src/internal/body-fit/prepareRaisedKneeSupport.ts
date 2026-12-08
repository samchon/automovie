import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

import type { IHumanBodyFitMeritMerit } from "./IHumanBodyFitMeritMerit";
import type { Candidate } from "./prepare-raised-knee-support/Candidate";
import type { ITripod } from "./prepare-raised-knee-support/ITripod";
import {
  prepareSupportHeight,
} from "./prepare-raised-knee-support/prepareSupportHeight";
import { tripodOf } from "./prepare-raised-knee-support/tripodOf";
import { prepareHumanBodyFitFit } from "./prepareHumanBodyFitFit";
import { HUMAN_FIT_VARIABLES_BODY } from "./variables/HUMAN_FIT_VARIABLES_BODY";

/**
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
