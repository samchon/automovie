import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanHand } from "../../posture/internal/HumanHand";
import {
  preparePlaceHumanHandSurface,
} from "../../internal/hand-placement/preparePlaceHumanHandSurface";
import { prepareHumanArmTargetFromWrist } from "../../internal/arm-placement/prepareHumanArmTargetFromWrist";

/*
 * The limb goal that puts a hand surface on its target: the wrist placed for
 * the asked rotation, and the surface declared as the goal's contact so the
 * resolver keeps it on the point when the rotation is out of range.
 * Parameter body: The body.
 * Parameter side: The arm.
 * Returns: The goal's reader, at the target.
 */
export function prepareHumanArmTargetGoal(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  target: Omit<IAutoMovieMotionHumanArmTarget.ITarget, "curl">,
) => IAutoMovieHumanLimbGoal {
  return (
    target: Omit<IAutoMovieMotionHumanArmTarget.ITarget, "curl">,
  ): IAutoMovieHumanLimbGoal => {
    if (target.offset !== undefined)
      return prepareHumanArmTargetFromWrist({ ...target.offset })(
        preparePlaceHumanHandSurface(target.offset)(
          target.point,
          target.rotation,
        ),
        target.bend,
      );
    const contact: IAutoMovieVector3 = HumanHand.prepareOffset(
      body,
      side,
      target.surface,
      target.shape,
    )().point;
    const wrist: IAutoMovieMotionHumanHand.IWrist =
      preparePlaceHumanHandSurface(contact)(target.point, target.rotation);
    return prepareHumanArmTargetFromWrist(contact)(wrist, target.bend);
  };
}
