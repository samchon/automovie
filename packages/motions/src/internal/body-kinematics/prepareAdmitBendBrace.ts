import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareFrame as humanHandPrepareFrame } from "../hand-placement/human-hand/prepareFrame";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { KNEE } from "./prepare-admit-bend-brace/KNEE";
import { THIGH } from "./prepare-admit-bend-brace/THIGH";
import { preparePoseBones } from "./preparePoseBones";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";

/**
 * Admit a bend's bracing palm on its thigh at the deepest second. A point-only
 * wrist fit may turn its palm away when the wrist's preferred rotation is
 * beyond range. A thigh can bear the body only on the palm and between the ends
 * of the femur, a half hand from each end clear of the built tangle allowance.
 * Parameter body: The bending body.
 * Parameter trajectory: The composed lowering.
 * Parameter free: The bracing hand's side.
 * Returns: The admission at a second of the lowering, the descent's end, the
 * deepest second, with the posture there, which the hold keeps.
 * When the palm faces away from the thigh or lies beyond
 * either end of the femur.
 */
export function prepareAdmitBendBrace(
  body: IAutoMovieMotionHumanBody,
  trajectory: IAutoMovieMotionHumanActionPlan,
  free: AutoMovieHumanSide,
): (
  t: number,
  filmTime?: number,
) => IAutoMovieResult<IAutoMovieMotionHumanPosture, IAutoMovieMotionError, null> {
  const knees: number = KNEE[free];
  const hips: number = THIGH[free];
  const resolved: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const frame: ReturnType<typeof humanHandPrepareFrame> =
    humanHandPrepareFrame(body, free, "palm", "flat");
  const margin: number =
    body.measure.hand / 2 - AutoMovieCoreFilmTolerance.SELF;
  return (
    t: number,
    filmTime?: number,
  ): IAutoMovieResult<IAutoMovieMotionHumanPosture, IAutoMovieMotionError, null> => {
    const held: IAutoMovieMotionHumanPosture = trajectory.posture(t);
    const shown: IAutoMovieResolvedBones = posed(resolved(held).pose);
    const knee: IAutoMovieVector3 = shown[knees]!.worldPosition;
    const femur: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      shown[hips]!.worldPosition,
      knee,
    );
    const axis: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(femur);
    const contact: IAutoMovieMotionHumanHand.IFrame = frame(shown);
    const delta: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      contact.point,
      knee,
    );
    const station: number = AutoMovieCoreVector3.dot(delta, axis);
    const radial: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
      delta,
      axis,
      -station,
    );
    if (
      AutoMovieCoreVector3.dot(contact.normal, radial) >= 0 ||
      station < margin ||
      AutoMovieCoreVector3.length(femur) - station < margin
    )
      return refuseHumanMotion({
        kind: "reach",
        axis: "region",
        value: `${free}UpperLeg`,
        reason:
          "the open support palm cannot bear against the front of the thigh between its ends",
        fix: "choose a lowering that leaves room for the bracing wrist",
      }, filmTime, contact.point);
    return { success: true, value: held };
  };
}
