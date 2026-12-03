import { AutoMovieEngineBoneIndex } from "@automovie/engine";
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
import { prepareFitHumanDigits } from "../../posture/internal/prepareFitHumanDigits";
import { readHumanDigitBones } from "../../posture/internal/readHumanDigitBones";
import { HUMAN_ARM_PLAYED_FINGERS } from "./HUMAN_ARM_PLAYED_FINGERS";
import { HUMAN_ARM_PLAYED_HAND_DIGITS } from "./HUMAN_ARM_PLAYED_HAND_DIGITS";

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
 * Parameter side: The hand.
 * Returns: The reader of the hand's digit joints, clinical degrees, by bone, at
 * the instant's base pose, the planned arms left out, the instant's posture so
 * far, whose digit goals for this hand the state fits, and the arm at its
 * goal's fit there, read only when the hand has a digit goal.
 */
export function prepareHumanArmPlayedGrasp(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  pose: IAutoMoviePose,
  posture: IAutoMovieMotionHumanPosture,
  arm: () => IAutoMovieMotionHumanArmAngles.IAngles,
) => IAutoMovieMotionHumanPosture["joints"] {
  const own: ReturnType<typeof prepareHumanArmPlayedDigits> =
    prepareHumanArmPlayedDigits(side);
  const fingers: ReturnType<typeof prepareFingers> = prepareFingers(side);
  const armed: ReturnType<typeof prepareArmed> = prepareArmed(side);
  const fit: ReturnType<typeof prepareFitHumanDigits> =
    prepareFitHumanDigits(body);
  return (
    pose: IAutoMoviePose,
    posture: IAutoMovieMotionHumanPosture,
    arm: () => IAutoMovieMotionHumanArmAngles.IAngles,
  ): IAutoMovieMotionHumanPosture["joints"] => {
    const goals:
      | NonNullable<IAutoMovieMotionHumanPosture["digits"]>
      | undefined = own(posture.digits);
    if (goals === undefined) return fingers(pose);
    return fingers(fit(armed(pose, arm()), goals));
  };
}

/*
 * A hand's own digit goals among a posture's, or none where it has none.
 */
export function prepareHumanArmPlayedDigits(
  side: AutoMovieHumanSide,
): (
  digits: IAutoMovieMotionHumanPosture["digits"],
) => NonNullable<IAutoMovieMotionHumanPosture["digits"]> | undefined {
  const hand: (typeof HUMAN_ARM_PLAYED_HAND_DIGITS)["left"] =
    side === "left"
      ? HUMAN_ARM_PLAYED_HAND_DIGITS.left
      : HUMAN_ARM_PLAYED_HAND_DIGITS.right;
  return (
    digits: IAutoMovieMotionHumanPosture["digits"],
  ): NonNullable<IAutoMovieMotionHumanPosture["digits"]> | undefined => {
    if (digits === undefined) return undefined;
    const out: NonNullable<IAutoMovieMotionHumanPosture["digits"]> = {};
    let found: boolean = false;
    for (const digit of hand) {
      const goal: IAutoMovieHumanDigitGoal | undefined = digits[digit];
      if (goal === undefined) continue;
      out[digit] = goal;
      found = true;
    }
    return found ? out : undefined;
  };
}

/*
 * A hand's digit joints as a pose has them, by bone; a digit the pose sets no
 * joint for is absent.
 */
function prepareFingers(
  side: AutoMovieHumanSide,
): (pose: IAutoMoviePose) => IAutoMovieMotionHumanPosture["joints"] {
  // The hand's digit bones, each read from the pose.
  const wanted: readonly { bone: AutoMovieHumanoidBone; place: number }[] =
    HUMAN_ARM_PLAYED_FINGERS.flatMap(
      (name: string): { bone: AutoMovieHumanoidBone; place: number }[] =>
        readHumanDigitBones(side, name).map(
          (
            bone: AutoMovieHumanoidBone,
          ): { bone: AutoMovieHumanoidBone; place: number } => ({
            bone,
            place: AutoMovieEngineBoneIndex[bone],
          }),
        ),
    );
  return (pose: IAutoMoviePose): IAutoMovieMotionHumanPosture["joints"] => {
    // The pose's joints by the place of their bone, the first of a bone kept.
    const posed: (IAutoMovieJointPose | undefined)[] = [];
    for (const j of pose.joints) {
      const place: number = AutoMovieEngineBoneIndex[j.bone];
      if (posed[place] === undefined) posed[place] = j;
    }
    const out: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const { bone, place } of wanted) {
      const joint: IAutoMovieJointPose | undefined = posed[place];
      if (joint !== undefined)
        out[bone] = [
          joint.flexion ?? 0,
          joint.abduction ?? 0,
          joint.twist ?? 0,
        ];
    }
    return out;
  };
}

/*
 * A pose with one arm's joints at given clinical angles, every other joint as
 * it was; an arm joint the pose lacks is added.
 */
function prepareArmed(
  side: AutoMovieHumanSide,
): (
  pose: IAutoMoviePose,
  arm: IAutoMovieMotionHumanArmAngles.IAngles,
) => IAutoMoviePose {
  const left: boolean = side === "left";
  const upperBone: AutoMovieHumanoidBone = left
    ? "leftUpperArm"
    : "rightUpperArm";
  const lowerBone: AutoMovieHumanoidBone = left
    ? "leftLowerArm"
    : "rightLowerArm";
  const handBone: AutoMovieHumanoidBone = left ? "leftHand" : "rightHand";
  return (
    pose: IAutoMoviePose,
    arm: IAutoMovieMotionHumanArmAngles.IAngles,
  ): IAutoMoviePose => {
    let upper: boolean = false;
    let lower: boolean = false;
    let hand: boolean = false;
    const joints: IAutoMovieJointPose[] = pose.joints.map(
      (joint: IAutoMovieJointPose): IAutoMovieJointPose => {
        if (joint.bone === upperBone) {
          upper = true;
          return turned(joint, arm.upper);
        }
        if (joint.bone === lowerBone) {
          lower = true;
          return turned(joint, arm.lower);
        }
        if (joint.bone === handBone) {
          hand = true;
          return turned(joint, arm.hand);
        }
        return joint;
      },
    );
    if (!upper) joints.push(turned({ bone: upperBone }, arm.upper));
    if (!lower) joints.push(turned({ bone: lowerBone }, arm.lower));
    if (!hand) joints.push(turned({ bone: handBone }, arm.hand));
    return { ...pose, joints };
  };
}

/*
 * A joint at given clinical angles.
 */
function turned(
  joint: Pick<IAutoMovieJointPose, "bone">,
  angles: readonly [number, number, number],
): IAutoMovieJointPose {
  return {
    ...joint,
    flexion: angles[0],
    abduction: angles[1],
    twist: angles[2],
  };
}
