import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanLieDown,
} from "@automovie/interface";

import { HumanHandShape } from "../../hand-kinematics/presets/HumanHandShape";
import { GET_UP_POSES } from "./GET_UP_POSES";

/**
 * The half-kneeling key with the given leading foot; the other knee bears.
 * The same key seeds transfers onto a raised knee.
 * Parameter lead: The leading foot's side.
 * Returns: The key, the authored right-leading one or its mirror.
 */
export function getUpHalfKneelingPose(
  lead: AutoMovieHumanSide,
): IAutoMovieMotionHumanLieDown.IPose {
  return lead === "left"
    ? {
        pitch: 5,
        roll: 0,
        joints: {
          ...HumanHandShape("right", "relaxed"),
          ...HumanHandShape("left", "relaxed"),
          leftUpperLeg: [90, 5, 0],
          leftLowerLeg: [90, 0, 0],
          leftFoot: [0, 0, 0],
          rightUpperLeg: [0, 5, 0],
          rightLowerLeg: [95, 0, 0],
          rightFoot: [-30, 0, 0],
          rightUpperArm: [20, 10, 0],
          leftUpperArm: [20, 10, 0],
        },
      }
    : GET_UP_POSES.halfKneel;
}
