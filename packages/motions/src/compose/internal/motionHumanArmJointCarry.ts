import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { prepareHumanArmCarryTrajectoryArms } from "./AutoMovieMotionHumanArmCarryTrajectory";

/*
 * Deprecated: a carry's path is the planner's, so a law moves its arm with
 * `carried` over its clock's span (`ICarry.span`), its goal's point and
 * contact the site, and this share-only carry and its clearing trajectory
 * (`HumanArmClearing.trajectory`) are retired once the last law has moved.
 *
 * A posture whose arms are carried in joint space between held angles and
 * their goals' solution: at share 0 each named arm holds the given angles, at
 * 1 the posture is returned as it is, and between them each joint is the
 * blend of its held rotation and the one the goal solves to
 * (`blendHumanJoint`), written as joints with the arm's goal removed.
 *
 * A hand leaving its rest for a goal, or returning, is on no surface, so
 * nothing asks its path to be straight; blending the solved joints keeps the
 * elbow on one trajectory, where hand goals solved afresh each second may change
 * the arm's solution between seconds. The shoulder is blended as a rotation,
 * since a raised shoulder has two clinical triples and the solve may return
 * either; the elbow and the wrist, which lack a freedom, angle by angle so
 * they stay on their axes. The blended forearm is then kept clear of the
 * trunk, the thighs, the other arm and the bodies its goal names
 * (`HumanPosture.IGoal.clear`) by the shoulder's abduction and the elbow's
 * flexion (`HumanArmClearance.cleared`), each end keeping its room.
 * Parameter body: The body.
 * Returns: The posture at: the posture with the goals of the arms to carry; the
 * held angles of each arm to carry, an arm absent left as it is; how far each
 * arm is from its held angles to its goal, clamped to [0, 1]; and the posture
 * with the goals the clearing trajectory is planned against, the arrival's, the
 * posture's own when absent. A trajectory planned against a fixed arrival is a
 * constant of the carry, so the arm moves continuously with the weight; one
 * planned against the goal of each second is solved again as the goal moves,
 * and its least clear turn steps where it crosses a ridge of the room. The
 * trade is that the keys are exactly clear for the arrival's goal and clear for
 * the goal of a second only as far as that goal has moved from it.
 */
export function prepareHumanArmJointCarry(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  from: Held,
  weight: number,
  planned?: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture {
  const both: ReturnType<typeof prepareHumanArmCarryTrajectoryArms> =
    prepareHumanArmCarryTrajectoryArms(body, ["left", "right"]);
  const left: ReturnType<typeof prepareHumanArmCarryTrajectoryArms> =
    prepareHumanArmCarryTrajectoryArms(body, ["left"]);
  const right: ReturnType<typeof prepareHumanArmCarryTrajectoryArms> =
    prepareHumanArmCarryTrajectoryArms(body, ["right"]);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    from: Held,
    weight: number,
    planned?: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    const w: number = Math.min(1, Math.max(0, weight));
    if (w >= 1 || (from.left === undefined && from.right === undefined))
      return posture;
    if (w <= 0) return writeHumanArms(posture, from.left, from.right);
    const solved: IAutoMoviePose = resolve(posture).pose;
    const planning: IAutoMoviePose =
      planned === undefined ? solved : resolve(planned).pose;
    const trajectories: ReturnType<typeof both> = (
      from.right === undefined ? left : from.left === undefined ? right : both
    )(from, solved, planning, posture.limbs);
    return writeHumanArms(
      posture,
      from.left === undefined ? undefined : trajectories.left!(w),
      from.right === undefined ? undefined : trajectories.right!(w),
    );
  };
}

/*
 * Each arm's held angles.
 */
type Held = Partial<
  Record<AutoMovieHumanSide, IAutoMovieMotionHumanArmAngles.IAngles>
>;

/*
 * A posture with the given arms written as joints and their goals removed.
 */
export function writeHumanArms(
  posture: IAutoMovieMotionHumanPosture,
  left: IAutoMovieMotionHumanArmClearance.IArm | undefined,
  right: IAutoMovieMotionHumanArmClearance.IArm | undefined,
): IAutoMovieMotionHumanPosture {
  const joints: IAutoMovieMotionHumanPosture["joints"] = { ...posture.joints };
  if (left !== undefined) {
    joints.leftUpperArm = left.upper;
    joints.leftLowerArm = left.lower;
    joints.leftHand = left.hand;
  }
  if (right !== undefined) {
    joints.rightUpperArm = right.upper;
    joints.rightLowerArm = right.lower;
    joints.rightHand = right.hand;
  }
  const { leftArm, ...unleft } = posture.limbs;
  const kept: IAutoMovieMotionHumanPosture["limbs"] =
    left === undefined ? posture.limbs : unleft;
  const { rightArm, ...unright } = kept;
  return { ...posture, joints, limbs: right === undefined ? kept : unright };
}
