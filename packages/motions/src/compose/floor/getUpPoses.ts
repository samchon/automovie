import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanGetUp,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanLieDown,
} from "@automovie/interface";

import { lieDownPoses } from "./lieDownPoses";
import { HumanHandShape } from "../../posture/internal/HumanHandShape";

/*
 * The floor rise's authored posture keys and reference duration. The support
 * planner's assist and the rise transition both seed their stances with them,
 * so they live apart from either planner; keep this module free of planners.
 */
export namespace getUpPoses {
  /*
   * The share of the trained young adult's supine-to-stand time a body takes,
   * seconds (Ulbrich et al. 2000: 2.6 s).
   */
  export const SECONDS: number = 2.6;

  /*
   * The postures of the routes, after `lieDown`'s floor postures (provisional
   * angles): the deep squat with the trunk forward and the arms reaching ahead,
   * the shanks leaning to the ankle's dorsiflexion range; the half kneel on the
   * trailing knee with the leading foot flat ahead; standing.
   */
  export const POSES: Readonly<
    Record<IAutoMovieMotionHumanGetUp.Stage, IAutoMovieMotionHumanLieDown.IPose>
  > = {
    sit: lieDownPoses.POSES.sit,
    squat: keyed(40, { hip: 120, knee: 100, ankle: 20, shoulder: 60 }),
    prone: lieDownPoses.POSES.prone,
    quadruped: lieDownPoses.POSES.quadruped,
    halfKneel: {
      pitch: 5,
      roll: 0,
      joints: {
        ...HumanHandShape("left", "relaxed"),
        ...HumanHandShape("right", "relaxed"),
        rightUpperLeg: [90, 5, 0],
        rightLowerLeg: [90, 0, 0],
        rightFoot: [0, 0, 0],
        leftUpperLeg: [0, 5, 0],
        leftLowerLeg: [95, 0, 0],
        leftFoot: [-30, 0, 0],
        leftUpperArm: [20, 10, 0],
        rightUpperArm: [20, 10, 0],
      },
    },
    stood: { pitch: 0, roll: 0, joints: {} },
  };
}

/*
 * A posture with its left and right sides exchanged.
 */
function mirrored(
  pose: IAutoMovieMotionHumanLieDown.IPose,
): IAutoMovieMotionHumanLieDown.IPose {
  const joints: IAutoMovieMotionHumanJoints.Angles = {};
  for (const [bone, angles] of Object.entries(pose.joints) as [
    AutoMovieHumanoidBone,
    readonly [number, number, number],
  ][])
    joints[
      (bone.startsWith("left")
        ? bone.replace(/^left/, "right")
        : bone.replace(/^right/, "left")) as AutoMovieHumanoidBone
    ] = angles;
  return { ...pose, joints };
}

/*
 * Symmetric limb angles of a keyed floor posture, degrees.
 */
interface IKeyedAngles {
  hip: number;
  knee: number;
  ankle: number;
  shoulder: number;
}

/*
 * A floor posture from its tilt and symmetric limb angles.
 */
function keyed(
  pitch: number,
  a: IKeyedAngles,
): IAutoMovieMotionHumanLieDown.IPose {
  // The hands at rest; every arm angle is the key's own below.
  const joints: IAutoMovieMotionHumanJoints.Angles = {
    ...HumanHandShape("left", "relaxed"),
    ...HumanHandShape("right", "relaxed"),
  };
  for (const side of ["left", "right"] as const) {
    joints[`${side}UpperLeg`] = [a.hip, 8, 0];
    joints[`${side}LowerLeg`] = [a.knee, 0, 0];
    joints[`${side}Foot`] = [a.ankle, 0, 0];
    joints[`${side}UpperArm`] = [a.shoulder, 10, 0];
    joints[`${side}LowerArm`] = [10, 0, 0];
  }
  return { pitch, roll: 0, joints };
}

/*
 * The half-kneeling key with the given leading foot; the other knee bears.
 * The same key seeds transfers onto a raised knee.
 * Parameter lead: The leading foot's side.
 * Returns: The key, the authored right-leading one or its mirror.
 */
export function getUpPosesHalfKneeling(
  lead: AutoMovieHumanSide,
): IAutoMovieMotionHumanLieDown.IPose {
  return lead === "left" ? mirrored(getUpPoses.POSES.halfKneel) : getUpPoses.POSES.halfKneel;
}
