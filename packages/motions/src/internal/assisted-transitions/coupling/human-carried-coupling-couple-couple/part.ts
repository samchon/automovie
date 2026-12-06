import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

/**
 * The contact window part a bone belongs to.
 */
export function part(
  bone: AutoMovieHumanoidBone,
): IAutoMovieMotionHumanContactWindow["part"] {
  if (bone === "hips") return "seat";
  if (
    bone === "leftHand" ||
    bone === "rightHand" ||
    bone === "leftFoot" ||
    bone === "rightFoot" ||
    bone === "leftUpperArm" ||
    bone === "rightUpperArm" ||
    bone === "leftLowerArm" ||
    bone === "rightLowerArm" ||
    bone === "leftUpperLeg" ||
    bone === "rightUpperLeg" ||
    bone === "leftLowerLeg" ||
    bone === "rightLowerLeg"
  )
    return bone;
  return "back";
}
