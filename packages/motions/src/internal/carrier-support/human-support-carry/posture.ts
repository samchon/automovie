import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupportCarry,
} from "@automovie/interface";

/**
 * A posture carried: its root, its heading and every limb goal not attached
 * to a bone moved by the carry; joint angles are the body's own and stay.
 * Contacts and task-limit points are end-joint-local offsets and remain
 * unchanged by the world's rigid motion.
 * Parameter carry: The carry.
 * Parameter posture: The posture planned at the start.
 * Returns: The carried posture.
 */
export function posture(
  carry: IAutoMovieMotionHumanSupportCarry.ICarry,
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanPosture {
  // A goal attached to a bone rides it already; a goal the posture lacks stays
  // lacking.
  const carried = (
    goal: IAutoMovieHumanLimbGoal,
  ): IAutoMovieHumanLimbGoal =>
    goal.on !== undefined
      ? goal
      : {
          ...goal,
          point: carry.point(goal.point),
          bend: carry.point(goal.bend),
          ...(goal.rotation === undefined
            ? {}
            : {
                rotation: AutoMovieEngineQuaternion.normalize(
                  AutoMovieEngineQuaternion.multiply(carry.turn, goal.rotation),
                ),
              }),
        };
  const { leftArm, rightArm, leftLeg, rightLeg } = posture.limbs;
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
    ...(leftArm === undefined ? {} : { leftArm: carried(leftArm) }),
    ...(rightArm === undefined ? {} : { rightArm: carried(rightArm) }),
    ...(leftLeg === undefined ? {} : { leftLeg: carried(leftLeg) }),
    ...(rightLeg === undefined ? {} : { rightLeg: carried(rightLeg) }),
  };
  return {
    ...posture,
    root: carry.point(posture.root),
    yaw: posture.yaw + carry.yaw,
    limbs,
  };
}
