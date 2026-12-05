import type {
  IAutoMovieMotionHumanGetUp,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanJoints,
} from "@automovie/interface";
import { LIE_DOWN_POSES } from "./LIE_DOWN_POSES";
import { HumanHandShape } from "../../hand-kinematics/presets/HumanHandShape";

/**
 * The postures of the routes, after `lieDown`'s floor postures (provisional
 * angles): the deep squat with the trunk forward and the arms reaching ahead,
 * the shanks leaning to the ankle's dorsiflexion range; the half kneel on the
 * trailing knee with the leading foot flat ahead; standing.
 */
export const GET_UP_POSES: Readonly<
  Record<IAutoMovieMotionHumanGetUp.Stage, IAutoMovieMotionHumanLieDown.IPose>
> = {
  sit: LIE_DOWN_POSES.sit,
  squat: keyed(40, { hip: 120, knee: 100, ankle: 20, shoulder: 60 }),
  prone: LIE_DOWN_POSES.prone,
  quadruped: LIE_DOWN_POSES.quadruped,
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

/**
 * Symmetric limb angles of a keyed floor posture, degrees.
 */
interface IKeyedAngles {
  hip: number;
  knee: number;
  ankle: number;
  shoulder: number;
}

/**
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
    leftUpperLeg: [a.hip, 8, 0],
    leftLowerLeg: [a.knee, 0, 0],
    leftFoot: [a.ankle, 0, 0],
    leftUpperArm: [a.shoulder, 10, 0],
    leftLowerArm: [10, 0, 0],
    rightUpperLeg: [a.hip, 8, 0],
    rightLowerLeg: [a.knee, 0, 0],
    rightFoot: [a.ankle, 0, 0],
    rightUpperArm: [a.shoulder, 10, 0],
    rightLowerArm: [10, 0, 0],
  };
  return { pitch, roll: 0, joints };
}
