import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

export const PREPARE_BASE_NESTLE_PARTS: Partial<Record<AutoMovieHumanoidBone, IAutoMovieMotionHumanPreparedPart["contacts"][number]["part"]>> = {
  head: "head",
  neck: "head",
  chest: "chest",
  upperChest: "chest",
  spine: "back",
  hips: "seat",
  leftShoulder: "leftUpperArm",
  rightShoulder: "rightUpperArm",
  leftUpperArm: "leftUpperArm",
  rightUpperArm: "rightUpperArm",
  leftLowerArm: "leftLowerArm",
  rightLowerArm: "rightLowerArm",
  leftHand: "leftHand",
  rightHand: "rightHand",
  leftUpperLeg: "leftUpperLeg",
  rightUpperLeg: "rightUpperLeg",
  leftLowerLeg: "leftLowerLeg",
  rightLowerLeg: "rightLowerLeg",
  leftFoot: "leftFoot",
  rightFoot: "rightFoot",
  leftToes: "leftFoot",
  rightToes: "rightFoot",
};
