import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePoseResolution,
} from "@automovie/interface";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { humanLimbReference } from "../../posture/internal/humanLimbReference";
import { humanTouchArmReferenceBoundedReference } from "./humanTouchArmReferenceBoundedReference";

/*
 * The joint reference for a hand laid on a region, from an actual arm fit.
 */
/*
 * The reference of an arm goal: the arm the posture resolver solves for it on
 * a posture, its forearm twist kept `MARGIN` degrees inside the forearm's
 * range. `laid` reads it for the arm laid on a region, and a touch that keeps
 * a held tool's rotation reads it for that arm.
 * Parameter body: The body.
 * Parameter posture: The posture the goal is solved on.
 * Parameter side: The arm.
 * Parameter goal: The arm's goal.
 * Parameter source: Optional same-body FK metadata borrowed by the posture solve.
 * Parameter projection: Optional genuine same-body ROM metadata borrowed by the
 * posture solve.
 * Parameter fitted: Optional: the pose of this posture with a goal of this arm
 * fitted, from a caller that holds the posture's pose without the arm and
 * fits the arm alone on it where that equals the posture's own solve
 * (`AutoMovieMotionHumanDrinkingArm.read`); absent, the posture is solved
 * here.
 * Returns: The reference.
 */
export function humanTouchArmReference(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  goal: IAutoMovieHumanLimbGoal,
  source?: IAutoMoviePoseResolution.ISource,
  projection?: IAutoMovieMotionHumanPosture.Projection,
  fitted?: (
    goal: IAutoMovieHumanLimbGoal,
  ) => Parameters<typeof humanLimbReference>[0],
): NonNullable<IAutoMovieHumanLimbGoal["reference"]> {
  const limb: "leftArm" | "rightArm" = `${side}Arm`;
  const solved: IAutoMovieHumanLimbReference = humanLimbReference(
    fitted !== undefined
      ? fitted(goal)
      : resolveHumanPosture(body, {
            ...posture,
            limbs: { ...posture.limbs, [limb]: goal },
          }, undefined, undefined, source).pose,
    limb,
  );

  return humanTouchArmReferenceBoundedReference(body, side, solved);
}
