import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareHumanLimbReference } from "../../posture/internal/prepareHumanLimbReference";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { prepareHumanTouchArmReferenceBoundedReference } from "./prepareHumanTouchArmReferenceBoundedReference";

/*
 * The joint reference for a hand laid on a region, from an actual arm fit.
 */
/*
 * The reference of an arm goal: the arm the posture resolver solves for it on
 * a posture, its forearm twist kept `MARGIN` degrees inside the forearm's
 * range. `laid` reads it for the arm laid on a region, and a touch that keeps
 * a held tool's rotation reads it for that arm.
 * Parameter body: The body.
 * Parameter side: The arm.
 * Returns: The reader of the reference from the posture the goal is solved on,
 * the arm's goal and, optionally, the pose of this posture with a goal of this
 * arm fitted, from a caller that holds the posture's pose without the arm and
 * fits the arm alone on it where that equals the posture's own solve
 * (`AutoMovieMotionHumanDrinkingArm.read`); absent, the posture is solved
 * here.
 */
export function prepareHumanTouchArmReference(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  posture: IAutoMovieMotionHumanPosture,
  goal: IAutoMovieHumanLimbGoal,
  fitted?: (goal: IAutoMovieHumanLimbGoal) => IAutoMoviePose,
) => NonNullable<IAutoMovieHumanLimbGoal["reference"]> {
  const limb: "leftArm" | "rightArm" = side === "left" ? "leftArm" : "rightArm";
  const reached: (
    posture: IAutoMovieMotionHumanPosture,
    goal: IAutoMovieHumanLimbGoal,
  ) => IAutoMovieMotionHumanPosture =
    side === "left"
      ? (posture, goal) => ({
          ...posture,
          limbs: { ...posture.limbs, leftArm: goal },
        })
      : (posture, goal) => ({
          ...posture,
          limbs: { ...posture.limbs, rightArm: goal },
        });
  const bounded: ReturnType<
    typeof prepareHumanTouchArmReferenceBoundedReference
  > = prepareHumanTouchArmReferenceBoundedReference(body, side);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const reference: ReturnType<typeof prepareHumanLimbReference> =
    prepareHumanLimbReference(limb);
  return (
    posture: IAutoMovieMotionHumanPosture,
    goal: IAutoMovieHumanLimbGoal,
    fitted?: (goal: IAutoMovieHumanLimbGoal) => IAutoMoviePose,
  ): NonNullable<IAutoMovieHumanLimbGoal["reference"]> =>
    bounded(
      reference(
        fitted !== undefined
          ? fitted(goal)
          : resolve(reached(posture, goal)).pose,
      ),
    );
}
