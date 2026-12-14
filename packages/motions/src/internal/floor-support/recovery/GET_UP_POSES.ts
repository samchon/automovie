import type {
  IAutoMovieMotionHumanGetUp,
  IAutoMovieMotionHumanLieDown,
} from "@automovie/interface";

import { HumanHandShape } from "../../hand-kinematics/presets/HumanHandShape";
import { LIE_DOWN_POSES } from "./LIE_DOWN_POSES";
import { keyed } from "./get-up-poses/keyed";
import { pose } from "./lie-down-poses/pose";

/**
 * The postures of the routes, after `lieDown`'s floor postures (provisional
 * angles): the deep squat with the trunk forward and the arms reaching ahead,
 * the shanks leaning to the ankle's dorsiflexion range; the half kneel on the
 * trailing knee with the leading foot flat ahead; standing.
 */
export const GET_UP_POSES: Readonly<
  Record<IAutoMovieMotionHumanGetUp.Stage, IAutoMovieMotionHumanLieDown.IPose>
> = {
  // The squat retains the heel and toe placements set here. Cancel the
  // shank tilt (pitch - hip + knee) so both feet start flat.
  sit: pose(-30, 0, { hip: 110, knee: 100, ankle: -40, shoulder: -40, elbow: 5 }),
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
