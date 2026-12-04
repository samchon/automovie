import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";

/*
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
): (t: number) => IAutoMovieMotionHumanPosture {
  const knees: number = KNEE[free];
  const hips: number = THIGH[free];
  const resolved: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const frame: ReturnType<typeof HumanHand.prepareFrame> =
    HumanHand.prepareFrame(body, free, "palm", "flat");
  const margin: number =
    body.measure.hand / 2 - AutoMovieEngineFilmTolerance.SELF;
  return (t: number): IAutoMovieMotionHumanPosture => {
    const held: IAutoMovieMotionHumanPosture = trajectory.posture(t);
    const shown: IAutoMovieResolvedBones = posed(resolved(held).pose);
    const knee: IAutoMovieVector3 = shown[knees]!.worldPosition;
    const femur: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      shown[hips]!.worldPosition,
      knee,
    );
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(femur);
    const contact: IAutoMovieMotionHumanHand.IFrame = frame(shown);
    const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      contact.point,
      knee,
    );
    const station: number = AutoMovieEngineVector3.dot(delta, axis);
    const radial: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      delta,
      axis,
      -station,
    );
    if (
      AutoMovieEngineVector3.dot(contact.normal, radial) >= 0 ||
      station < margin ||
      AutoMovieEngineVector3.length(femur) - station < margin
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "region",
        value: `${free}UpperLeg`,
        reason:
          "the open support palm cannot bear against the front of the thigh between its ends",
        fix: "choose a lowering that leaves room for the bracing wrist",
      });
    return held;
  };
}

/*
 * The bracing side's knee bone, by the side.
 */
const KNEE: Readonly<Record<AutoMovieHumanSide, number>> = {
  left: AutoMovieEngineBoneIndex.leftLowerLeg,
  right: AutoMovieEngineBoneIndex.rightLowerLeg,
};

/*
 * The bracing side's thigh bone, by the side.
 */
const THIGH: Readonly<Record<AutoMovieHumanSide, number>> = {
  left: AutoMovieEngineBoneIndex.leftUpperLeg,
  right: AutoMovieEngineBoneIndex.rightUpperLeg,
};
