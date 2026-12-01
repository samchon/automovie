import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanHand } from "../../posture/internal/HumanHand";
import { placeHumanHandSurface } from "../../posture/internal/placeHumanHandSurface";
import { humanFramePoint } from "../../posture/internal/HumanFrame";
import { humanFrameLocal } from "../../posture/internal/HumanFrame";
import { humanFrameTurn } from "../../posture/internal/HumanFrame";

/*
 * What an arm primitive is given: a hand surface's target, the origin the hand
 * leaves from and returns to, and the wrist goal the two make.
 *
 * The members are `AutoMovieMotionHumanArm`'s, which names them; they live here
 * so the carry, the move and the phrases read them without reading each other.
 */

/*
 * Where a hand surface is on a pose, as an origin in a floor frame.
 * Parameter body: The body.
 * Parameter bones: The pose's resolved bones.
 * Parameter frame: The performer's floor frame at that pose.
 * Parameter side: The hand.
 * Parameter surface: The surface.
 * Returns: The origin.
 */
export function humanArmTargetOrigin(
  body: IAutoMovieMotionHumanBody,
  bones: ReadonlyMap<
    AutoMovieHumanoidBone,
    Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">
  >,
  frame: IAutoMovieMotionHumanFrame,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
): IAutoMovieMotionHumanArmTarget.IOrigin {
  return {
    point: humanFrameLocal(
      frame,
      HumanHand.frame(body, bones, side, surface, "relaxed").point,
    ),
    rotation: AutoMovieEngineQuaternion.multiply(
      humanFrameTurn(-frame.yaw),
      bones.get(`${side}Hand`)!.worldRotation,
    ),
  };
}

/*
 * An origin's surface point in the world on a posture.
 * Parameter posture: The posture whose root and heading carry the origin.
 * Parameter from: The origin.
 * Returns: The world point, metres.
 */
export function humanArmTargetPoint(
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  from: IAutoMovieMotionHumanArmTarget.IOrigin,
): IAutoMovieVector3 {
  return humanFramePoint(
    { origin: posture.root, yaw: posture.yaw },
    from.point,
  );
}

/*
 * The limb goal that puts a hand surface on its target: the wrist placed for
 * the asked rotation, and the surface declared as the goal's contact so the
 * resolver keeps it on the point when the rotation is out of range.
 * Parameter body: The body.
 * Parameter side: The arm.
 * Parameter target: The target.
 * Returns: The goal.
 */
export function humanArmTargetGoal(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  target: Omit<IAutoMovieMotionHumanArmTarget.ITarget, "curl">,
): IAutoMovieHumanLimbGoal {
  if (target.offset !== undefined)
    return humanArmTargetFromWrist(
      placeHumanHandSurface(target.offset, target.point, target.rotation),
      target.bend,
      { ...target.offset },
    );
  const wrist: IAutoMovieMotionHumanHand.IWrist = HumanHand.place(
    body,
    side,
    target.surface,
    target.point,
    target.rotation,
    target.shape,
  );
  const contact: IAutoMovieVector3 = HumanHand.offset(
    body,
    side,
    target.surface,
    target.shape,
  ).point;
  return humanArmTargetFromWrist(wrist, target.bend, contact);
}

/*
 * Keep an already placed wrist and its actual elbow hint as a contact goal.
 * Parameter wrist: Actual wrist point/rotation from the owning surface placement.
 * Parameter bend: Actual world-metre elbow hint, including a completed default
 * search.
 * Parameter contact: Original hand-local surface offset in metres.
 * Returns: A fresh goal wrapper borrowing these numerical payloads; a contact
 * shorter than 1e-9 metres is absent.
 */
export function humanArmTargetFromWrist(
  wrist: IAutoMovieMotionHumanHand.IWrist,
  bend: IAutoMovieVector3,
  contact: IAutoMovieVector3,
): IAutoMovieHumanLimbGoal {
  return assembled(
    wrist,
    bend,
    contact,
    AutoMovieEngineVector3.length(contact) >= 1e-9,
  );
}

/*
 * Prepare a fixed local hand surface while world placement keeps varying.
 */
export function prepareHumanArmTargetSurfaceGoal(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
  shape: IAutoMovieMotionHumanHand.Shape,
): (
  target: Pick<
    IAutoMovieMotionHumanArmTarget.ITarget,
    "point" | "rotation" | "bend"
  >,
) => IAutoMovieHumanLimbGoal {
  const contact: IAutoMovieVector3 = {
    ...HumanHand.offset(body, side, surface, shape).point,
  };
  const hasContact: boolean = AutoMovieEngineVector3.length(contact) >= 1e-9;
  return (
    target: Pick<
      IAutoMovieMotionHumanArmTarget.ITarget,
      "point" | "rotation" | "bend"
    >,
  ): IAutoMovieHumanLimbGoal =>
    assembled(
      placeHumanHandSurface(contact, target.point, target.rotation),
      target.bend,
      hasContact ? { ...contact } : contact,
      hasContact,
    );
}

/*
 * Emit target rows of one body, side, surface and shape, each carrying the
 * surface's hand-local offset read once for all of them.
 */
export function prepareHumanArmTargetTarget(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
  shape: IAutoMovieMotionHumanHand.Shape,
): (
  placement: Omit<
    IAutoMovieMotionHumanArmTarget.ITarget,
    "surface" | "shape"
  >,
) => IAutoMovieMotionHumanArmTarget.ITarget {
  const offset: IAutoMovieVector3 = Object.freeze({
    ...HumanHand.offset(body, side, surface, shape).point,
  });
  return (
    placement: Omit<
      IAutoMovieMotionHumanArmTarget.ITarget,
      "surface" | "shape"
    >,
  ): IAutoMovieMotionHumanArmTarget.ITarget => ({
    surface,
    shape,
    ...placement,
    offset,
  });
}

/*
 * Emit sided target rows of one body, side, surface and shape, each carrying
 * the surface's hand-local offset read once for all of them.
 */
export function prepareHumanArmTargetSidedTarget(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
  shape: IAutoMovieMotionHumanHand.Shape,
): (
  placement: Omit<
    IAutoMovieMotionHumanArmTarget.ITarget,
    "surface" | "shape"
  >,
) => IAutoMovieMotionHumanArmTarget.ISided {
  const offset: IAutoMovieVector3 = Object.freeze({
    ...HumanHand.offset(body, side, surface, shape).point,
  });
  return (
    placement: Omit<
      IAutoMovieMotionHumanArmTarget.ITarget,
      "surface" | "shape"
    >,
  ): IAutoMovieMotionHumanArmTarget.ISided => ({
    side,
    surface,
    shape,
    ...placement,
    offset,
  });
}

/*
 * The one goal field assembly; preparation may share the fixed contact
 * decision.
 */
function assembled(
  wrist: IAutoMovieMotionHumanHand.IWrist,
  bend: IAutoMovieVector3,
  contact: IAutoMovieVector3,
  hasContact: boolean,
): IAutoMovieHumanLimbGoal {
  return {
    point: wrist.point,
    rotation: wrist.rotation,
    bend,
    ...(hasContact ? { contact } : {}),
  };
}
