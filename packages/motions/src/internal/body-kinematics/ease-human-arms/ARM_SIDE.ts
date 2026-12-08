import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
} from "@automovie/interface";

/**
 * The side of the arm a bone is of: the upper arm, the forearm, the hand and
 * the fifteen bones of the digits; none for a bone of no arm.
 */
export const ARM_SIDE: Readonly<Partial<Record<AutoMovieHumanoidBone, AutoMovieHumanSide>>> =
  {
    leftUpperArm: "left",
    leftLowerArm: "left",
    leftHand: "left",
    leftThumbMetacarpal: "left",
    leftThumbProximal: "left",
    leftThumbDistal: "left",
    leftIndexProximal: "left",
    leftIndexIntermediate: "left",
    leftIndexDistal: "left",
    leftMiddleProximal: "left",
    leftMiddleIntermediate: "left",
    leftMiddleDistal: "left",
    leftRingProximal: "left",
    leftRingIntermediate: "left",
    leftRingDistal: "left",
    leftLittleProximal: "left",
    leftLittleIntermediate: "left",
    leftLittleDistal: "left",
    rightUpperArm: "right",
    rightLowerArm: "right",
    rightHand: "right",
    rightThumbMetacarpal: "right",
    rightThumbProximal: "right",
    rightThumbDistal: "right",
    rightIndexProximal: "right",
    rightIndexIntermediate: "right",
    rightIndexDistal: "right",
    rightMiddleProximal: "right",
    rightMiddleIntermediate: "right",
    rightMiddleDistal: "right",
    rightRingProximal: "right",
    rightRingIntermediate: "right",
    rightRingDistal: "right",
    rightLittleProximal: "right",
    rightLittleIntermediate: "right",
    rightLittleDistal: "right",
  };
