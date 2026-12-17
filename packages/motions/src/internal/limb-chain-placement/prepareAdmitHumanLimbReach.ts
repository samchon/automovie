import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareCylinderWrist } from "../contact-freedom/prepareCylinderWrist";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { humanLimbChain } from "./humanLimbChain";
import { prepareHumanAttachmentBones } from "./prepareHumanAttachmentBones";
import { prepareHumanLimbGoalWorld } from "./prepareHumanLimbGoalWorld";

/**
 * Admit an exact goal (`IAutoMovieHumanLimbGoal.reach`) only within the
 * limb's reach: its end-joint point no farther from the limb's root joint
 * (shoulder or hip), as the pose before the fit places it, than the limb's
 * two segments reach, plus `REACH_TOLERANCE`. A goal attached to a bone is
 * read in the world first (`prepareHumanLimbGoalWorld`). A goal that reaches
 * `"toward"` (the default) is admitted as it is: the limb stops short of it.
 * Parameter body: The performer's body.
 * Parameter limb: The limb.
 * Returns: The admission, at the pose before the fit, of a goal, which it gives
 * back with a reachable roll when the nominal wrist lies beyond reach on
 * a cylindrical grip. The subsequent fit still checks the joints and contact.
 * A `reach` refusal on `<limb>.point` whose value is the shortfall,
 * millimetres.
 */
export function prepareAdmitHumanLimbReach(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
): (
  pose: IAutoMoviePose,
  goal: IAutoMovieHumanLimbGoal,
  filmTime?: number,
) => IAutoMovieResult<IAutoMovieHumanLimbGoal, IAutoMovieMotionError, null> {
  const chain: IAutoMoviePlantChain = humanLimbChain(limb);
  const demanded: readonly AutoMovieHumanoidBone[] = [
    chain.upper,
    chain.lower,
    chain.effector,
  ];
  const upper: number = AutoMovieCoreBoneIndex[chain.upper];
  const lower: number = AutoMovieCoreBoneIndex[chain.lower];
  const effector: number = AutoMovieCoreBoneIndex[chain.effector];
  const world: ReturnType<typeof prepareHumanLimbGoalWorld> =
    prepareHumanLimbGoalWorld(body, limb);
  const read: ReturnType<typeof prepareHumanAttachmentBones> =
    prepareHumanAttachmentBones(body, demanded);
  return (
    pose: IAutoMoviePose,
    goal: IAutoMovieHumanLimbGoal,
    filmTime?: number,
  ): IAutoMovieResult<IAutoMovieHumanLimbGoal, IAutoMovieMotionError, null> => {
    if (goal.reach !== "exact") return { success: true, value: goal };
    const bones: IAutoMovieResolvedBones = read(
      pose,
      goal.on !== undefined && !demanded.includes(goal.on) ? goal.on : undefined,
    );
    const root: IAutoMovieVector3 = bones[upper]!.worldPosition;
    const middle: IAutoMovieVector3 = bones[lower]!.worldPosition;
    const end: IAutoMovieVector3 = bones[effector]!.worldPosition;
    const length: number =
      AutoMovieCoreVector3.distance(root, middle) +
      AutoMovieCoreVector3.distance(middle, end);
    const placed: IAutoMovieHumanLimbGoal = world(pose, goal, () => bones);
    const point: IAutoMovieVector3 = placed.point;
    const distance: number = AutoMovieCoreVector3.distance(root, point);
    if (distance <= length + ADMIT_HUMAN_LIMB_GOAL_REACH_TOLERANCE)
      return { success: true, value: goal };
    if (goal.freedom?.type === "cylinder" && goal.contact !== undefined &&
        goal.rotation !== undefined && placed.rotation !== undefined) {
      // Align the radial offsets in the plane normal to the bar, as in
      // ozz-animation 744eb9d99f60, IKTwoBoneJob's pole-plane alignment.
      // The closest wrist maximizes (site - root) dot R contact.
      const axis: IAutoMovieVector3 = goal.freedom.axis;
      const radial: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
        goal.contact,
        axis,
        -AutoMovieCoreVector3.dot(goal.contact, axis),
      );
      const toward: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        goal.contact,
        AutoMovieCoreQuaternion.rotateVector(
          AutoMovieCoreQuaternion.inverse(placed.rotation),
          AutoMovieCoreVector3.subtract(point, root),
        ),
      );
      const sine: number = AutoMovieCoreVector3.dot(
        AutoMovieCoreVector3.cross(axis, radial),
        toward,
      );
      const cosine: number = AutoMovieCoreVector3.dot(radial, toward);
      if (sine !== 0 || cosine !== 0) {
        const nearest: IAutoMovieHumanLimbGoal = prepareCylinderWrist(
          goal, goal.rotation, goal.contact, axis,
        )(Math.atan2(sine, cosine) * 180 / Math.PI);
        if (AutoMovieCoreVector3.distance(root, world(pose, nearest, () => bones).point) <=
            length + ADMIT_HUMAN_LIMB_GOAL_REACH_TOLERANCE)
          return { success: true, value: nearest };
      }
    }
    const short: number = (distance - length) * 1000;
    return {
      success: false,
      value: null,
      errors: [toHumanMotionError({
        kind: "reach",
        axis: `${limb}.point`,
        value: short,
        feasible: { kind: "range", minimum: 0, maximum: length, unit: "m" },
        reason: `the ${limb}'s exact goal lies ${short.toFixed(1)} mm past its reach: ${distance.toFixed(3)} m from its root joint, which its segments reach ${length.toFixed(3)} m from`,
        fix: "bring the goal within the limb's reach, or let the limb reach toward it",
      }, filmTime, point)],
    };
  };
}

/**
 * How far past the limb's reach an exact goal may lie before it is refused,
 * metres: the millimetre the fit and the planner read positions to.
 */
const ADMIT_HUMAN_LIMB_GOAL_REACH_TOLERANCE: number = 0.001;
