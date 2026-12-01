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
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";

/*
 * Admit a bend's bracing palm on its thigh at the deepest second. A point-only
 * wrist fit may turn its palm away when the wrist's preferred rotation is
 * beyond range. A thigh can bear the body only on the palm and between the ends
 * of the femur, a half hand from each end clear of the built tangle allowance.
 * Parameter body: The bending body.
 * Parameter trajectory: The composed lowering.
 * Parameter down: The descent's duration, seconds: the deepest second.
 * Parameter free: The bracing hand's side.
 * Returns: The posture at the deepest second, which the hold keeps.
 * When the palm faces away from the thigh or lies beyond
 * either end of the femur.
 */
export function admitBendBrace(
  body: IAutoMovieMotionHumanBody,
  trajectory: IAutoMovieMotionHumanActionPlan,
  down: number,
  free: AutoMovieHumanSide,
): IAutoMovieMotionHumanPosture {
  const held: IAutoMovieMotionHumanPosture = trajectory.posture(down);
  const shown: IAutoMovieResolvedBones = poseBones(
    body,
    resolveHumanPosture(body, held).pose,
  );
  const knee: IAutoMovieVector3 =
    shown[AutoMovieEngineBoneIndex[`${free}LowerLeg`]]!.worldPosition;
  const femur: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    shown[AutoMovieEngineBoneIndex[`${free}UpperLeg`]]!.worldPosition,
    knee,
  );
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(femur);
  const contact: IAutoMovieMotionHumanHand.IFrame = HumanHand.frame(
    body,
    shown,
    free,
    "palm",
    "flat",
  );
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
  const margin: number =
    body.measure.hand / 2 - AutoMovieEngineFilmTolerance.SELF;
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
}
