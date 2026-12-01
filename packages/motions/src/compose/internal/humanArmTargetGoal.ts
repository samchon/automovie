import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HumanHand } from "../../posture/internal/HumanHand";
import { placeHumanHandSurface } from "../../posture/internal/placeHumanHandSurface";
import { humanArmTargetFromWrist } from "./humanArmTargetFromWrist";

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
