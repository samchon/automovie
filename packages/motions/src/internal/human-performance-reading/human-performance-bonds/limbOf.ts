import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IBound } from "./IBound";

/**
 * The limb that carries a bone, with its end and middle bones; none for the
 * trunk and the head.
 */
export function limbOf(bone: AutoMovieHumanoidBone): IBound | undefined {
  switch (bone) {
    case "leftShoulder":
    case "leftUpperArm":
    case "leftLowerArm":
    case "leftHand":
      return { limb: "leftArm", end: "leftHand", middle: "leftLowerArm" };
    case "rightShoulder":
    case "rightUpperArm":
    case "rightLowerArm":
    case "rightHand":
      return { limb: "rightArm", end: "rightHand", middle: "rightLowerArm" };
    case "leftUpperLeg":
    case "leftLowerLeg":
    case "leftFoot":
    case "leftToes":
      return { limb: "leftLeg", end: "leftFoot", middle: "leftLowerLeg" };
    case "rightUpperLeg":
    case "rightLowerLeg":
    case "rightFoot":
    case "rightToes":
      return { limb: "rightLeg", end: "rightFoot", middle: "rightLowerLeg" };
    case "hips":
    case "spine":
    case "chest":
    case "upperChest":
    case "neck":
    case "head":
    case "leftEye":
    case "rightEye":
    case "jaw":
    case "leftThumbMetacarpal":
    case "leftThumbProximal":
    case "leftThumbDistal":
    case "leftIndexProximal":
    case "leftIndexIntermediate":
    case "leftIndexDistal":
    case "leftMiddleProximal":
    case "leftMiddleIntermediate":
    case "leftMiddleDistal":
    case "leftRingProximal":
    case "leftRingIntermediate":
    case "leftRingDistal":
    case "leftLittleProximal":
    case "leftLittleIntermediate":
    case "leftLittleDistal":
    case "rightThumbMetacarpal":
    case "rightThumbProximal":
    case "rightThumbDistal":
    case "rightIndexProximal":
    case "rightIndexIntermediate":
    case "rightIndexDistal":
    case "rightMiddleProximal":
    case "rightMiddleIntermediate":
    case "rightMiddleDistal":
    case "rightRingProximal":
    case "rightRingIntermediate":
    case "rightRingDistal":
    case "rightLittleProximal":
    case "rightLittleIntermediate":
    case "rightLittleDistal":
      return undefined;
  }
}
