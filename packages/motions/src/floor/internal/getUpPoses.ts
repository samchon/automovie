import type {
  IAutoMovieMotionHumanGetUp,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanLieDown,
} from "@automovie/interface";

import { HumanHand } from "../../posture/internal/HumanHand";
import { lieDownPoses } from "../../compose/floor/lieDownPoses";

/*
 * The floor rise's authored posture keys and reference duration. They live
 * below `getUp` because the support planner's assist seeds its stances with
 * them while `getUp` plans through the support planner; reading them from the
 * rise law would close a support -> assist -> rise -> support value cycle.
 * Keep this module free of planners.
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
        ...HumanHand.shape("left", "relaxed"),
        ...HumanHand.shape("right", "relaxed"),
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
    ...HumanHand.shape("left", "relaxed"),
    ...HumanHand.shape("right", "relaxed"),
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
