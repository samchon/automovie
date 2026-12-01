import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanDigitGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";
import { fitHumanDigits } from "../../posture/internal/fitHumanDigits";
import { readHumanDigitBones } from "../../posture/internal/readHumanDigitBones";
import { HUMAN_ARM_PLAYED_FINGERS } from "./HUMAN_ARM_PLAYED_FINGERS";
import { HUMAN_ARM_PLAYED_HAND_DIGITS } from "./HUMAN_ARM_PLAYED_HAND_DIGITS";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * A planned arm's hand fingers as the plan carries them: one finger state, in
 * joint space, that the planner reads the hand by and the display plays
 * unchanged, MoveIt's grasp convention (`moveit_msgs/Grasp`,
 * ros-planning/moveit_msgs, BSD-3-Clause: a grasp's `grasp_pose` with its
 * `grasp_posture`, the finger joints the plan carries for execution to play).
 * No digit is fitted after the plan, so the fingers the audit reads are the
 * ones the planner kept clear.
 *
 * At each instant the planner reads, a hand whose posture gives its digits
 * goals takes them fitted (`fitHumanDigits`) with its arm at its goal's
 * own fit there, the grasp pose that grasp posture belongs to; a hand with no
 * digit goal keeps the digits its base pose has. Between those instants the
 * state is played linearly in each joint, as joint_trajectory_controller
 * (ros-controls/ros_controllers, BSD-3-Clause) plays a trajectory whose points
 * give positions alone.
 */

/*
 * A hand's finger state at one instant of the plan, in joint space.
 * Parameter body: The body.
 * Parameter pose: The instant's base pose, the planned arms left out.
 * Parameter posture: The instant's posture so far, whose digit goals for this
 * hand the state fits.
 * Parameter side: The hand.
 * Parameter arm: The arm at its goal's fit there, read only when the hand has a
 * digit goal.
 * Returns: The hand's digit joints, clinical degrees, by bone.
 */
export function humanArmPlayedGrasp(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  arm: () => IAutoMovieMotionHumanArmAngles.IAngles,
): IAutoMovieMotionHumanPosture["joints"] {
  const goals: NonNullable<IAutoMovieMotionHumanPosture["digits"]> | undefined =
    own(posture.digits, side);
  if (goals === undefined) return of(pose, side);
  return of(fitHumanDigits(body, armed(pose, side, arm()), goals), side);
}

/*
 * A hand's own digit goals among a posture's, or none where it has none.
 */
function own(
  digits: IAutoMovieMotionHumanPosture["digits"],
  side: AutoMovieHumanSide,
): NonNullable<IAutoMovieMotionHumanPosture["digits"]> | undefined {
  if (digits === undefined) return undefined;
  const out: NonNullable<IAutoMovieMotionHumanPosture["digits"]> = {};
  let found: boolean = false;
  for (const digit of HUMAN_ARM_PLAYED_HAND_DIGITS[side]) {
    const goal: IAutoMovieHumanDigitGoal | undefined = digits[digit];
    if (goal === undefined) continue;
    out[digit] = goal;
    found = true;
  }
  return found ? out : undefined;
}

/*
 * A hand's digit joints as a pose has them, by bone; a digit the pose sets no
 * joint for is absent.
 */
function of(
  pose: IAutoMoviePose,
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanPosture["joints"] {
  const wanted: readonly AutoMovieHumanoidBone[] =
    HUMAN_ARM_PLAYED_FINGERS.flatMap((name: string): AutoMovieHumanoidBone[] =>
      readHumanDigitBones(side, name),
    );
  const out: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const joint of pose.joints)
    if (wanted.includes(joint.bone))
      out[joint.bone] = [
        joint.flexion ?? 0,
        joint.abduction ?? 0,
        joint.twist ?? 0,
      ];
  return out;
}

/*
 * A pose with one arm's joints at given clinical angles, every other joint as
 * it was; an arm joint the pose lacks is added.
 */
function armed(
  pose: IAutoMoviePose,
  side: AutoMovieHumanSide,
  arm: IAutoMovieMotionHumanArmAngles.IAngles,
): IAutoMoviePose {
  const set: readonly (readonly [number, number, number] | undefined)[] =
    new Map<AutoMovieHumanoidBone, readonly [number, number, number]>([
      [`${side}UpperArm`, arm.upper],
      [`${side}LowerArm`, arm.lower],
      [`${side}Hand`, arm.hand],
    ]);
  const seen: AutoMovieHumanoidBone[] = [];
  const joints: IAutoMovieJointPose[] = pose.joints.map(
    (joint: IAutoMovieJointPose): IAutoMovieJointPose => {
      const angles: readonly [number, number, number] | undefined =
        set[AutoMovieEngineBoneIndex[joint.bone]];
      if (angles === undefined) return joint;
      if (!seen.includes(joint.bone)) seen.push(joint.bone);
      return {
        ...joint,
        flexion: angles[0],
        abduction: angles[1],
        twist: angles[2],
      };
    },
  );
  for (const [bone, angles] of set)
    if (!seen.includes(bone))
      joints.push({
        bone,
        flexion: angles[0],
        abduction: angles[1],
        twist: angles[2],
      });
  return { ...pose, joints };
}
