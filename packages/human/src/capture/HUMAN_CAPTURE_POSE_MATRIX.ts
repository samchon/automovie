import type { IAutoMovieJointPose } from "@automovie/interface";

import type { IHumanCapturePoseEntry } from "./IHumanCapturePoseEntry";

function j(
  bone: IAutoMovieJointPose["bone"],
  flexion: number | null = null,
  abduction: number | null = null,
  twist: number | null = null,
): IAutoMovieJointPose {
  return { bone, flexion, abduction, twist };
}

/**
 * Twelve poses spanning the full human articulation envelope for one-shot
 * visual debugging (#3182, #4654): neutral, high shoulder abduction raise,
 * compound shoulder flexion + opposite humeral twist, deep elbow flexion,
 * forearm pronation/supination, deep hip flexion, wide hip abduction + T-pose,
 * deep knee flexion + ankle/toes, spine/neck bend & twist, full hand fist,
 * natural jaw opening + eye gaze, and a dynamic compound athletic stride.
 */
export const HUMAN_CAPTURE_POSE_MATRIX: readonly IHumanCapturePoseEntry[] = [
  {
    name: "neutral",
    joints: [],
  },
  {
    name: "shoulder-abduction-raise",
    joints: [
      j("leftShoulder", 0, 26, 0),
      j("rightShoulder", 0, 26, 0),
      j("leftUpperArm", 5, 118, -20),
      j("rightUpperArm", 5, 118, -20),
      j("leftLowerArm", 35, 0, 0),
      j("rightLowerArm", 35, 0, 0),
    ],
  },
  {
    name: "shoulder-flexion-twist-compound",
    joints: [
      j("leftShoulder", 10, 14, 0),
      j("rightShoulder", 10, 14, 0),
      j("leftUpperArm", 115, 28, 55),
      j("rightUpperArm", 115, 28, -55),
      j("leftLowerArm", 55, 0, 0),
      j("rightLowerArm", 55, 0, 0),
    ],
  },
  {
    name: "elbow-deep-flexion",
    joints: [
      j("leftUpperArm", 25, 18, 0),
      j("rightUpperArm", 25, 18, 0),
      j("leftLowerArm", 135, 0, 0),
      j("rightLowerArm", 135, 0, 0),
    ],
  },
  {
    name: "forearm-twist-pronation-supination",
    joints: [
      j("leftUpperArm", 20, 18, 0),
      j("rightUpperArm", 20, 18, 0),
      j("leftLowerArm", 90, 0, 85),
      j("rightLowerArm", 90, 0, -85),
      j("leftHand", 25, 0, 0),
      j("rightHand", -25, 0, 0),
    ],
  },
  {
    name: "hip-deep-flexion-high-knee",
    joints: [
      j("leftUpperLeg", 105, 8, -10),
      j("leftLowerLeg", 115, 0, 0),
      j("leftFoot", 15, 0, 0),
      j("leftUpperArm", -25, 18, 0),
      j("leftLowerArm", 50, 0, 0),
      j("rightUpperArm", 45, 18, 0),
      j("rightLowerArm", 85, 0, 0),
    ],
  },
  {
    name: "hip-abduction-external-rotation",
    joints: [
      j("leftUpperLeg", 22, 48, -35),
      j("rightUpperLeg", 22, 48, -35),
      j("leftLowerLeg", 35, 0, 0),
      j("rightLowerLeg", 35, 0, 0),
      j("leftUpperArm", 0, 90, 0),
      j("rightUpperArm", 0, 90, 0),
      j("leftLowerArm", 15, 0, 0),
      j("rightLowerArm", 15, 0, 0),
    ],
  },
  {
    name: "knee-deep-flexion-ankle-toes",
    joints: [
      j("leftUpperLeg", 42, 5, 0),
      j("leftLowerLeg", 140, 0, 0),
      j("leftFoot", -35, 0, 0),
      j("leftToes", 40, 0, 0),
      j("rightUpperLeg", 32, 5, 0),
      j("rightLowerLeg", 45, 0, 0),
      j("rightFoot", 25, 0, 0),
      j("rightToes", 35, 0, 0),
    ],
  },
  {
    name: "spine-neck-bend-twist",
    joints: [
      j("spine", 15, 8, 12),
      j("chest", 12, 8, 15),
      j("upperChest", 8, 5, 10),
      j("neck", 10, 10, 20),
      j("head", 8, 5, 15),
    ],
  },
  {
    name: "hand-fist-wrist",
    joints: [
      j("leftUpperArm", 45, 18, 10),
      j("leftLowerArm", 95, 0, -25),
      j("leftHand", 30, 0, 0),
      j("leftThumbMetacarpal", 45, 15, 15),
      j("leftThumbProximal", 55, 0, 0),
      j("leftThumbDistal", 60, 0, 0),
      j("leftIndexProximal", 85, 0, 0),
      j("leftIndexIntermediate", 95, 0, 0),
      j("leftIndexDistal", 65, 0, 0),
      j("leftMiddleProximal", 85, 0, 0),
      j("leftMiddleIntermediate", 95, 0, 0),
      j("leftMiddleDistal", 65, 0, 0),
      j("leftRingProximal", 85, 0, 0),
      j("leftRingIntermediate", 95, 0, 0),
      j("leftRingDistal", 65, 0, 0),
      j("leftLittleProximal", 85, 0, 0),
      j("leftLittleIntermediate", 95, 0, 0),
      j("leftLittleDistal", 65, 0, 0),
    ],
  },
  {
    name: "jaw-open-eye-gaze",
    joints: [
      j("neck", -4, 0, 8),
      j("head", -4, 0, 12),
      j("jaw", 10, 0, 0),
      j("leftEye", -10, 25, 0),
      j("rightEye", -10, 25, 0),
    ],
  },
  {
    name: "athletic-compound",
    joints: [
      j("spine", 12, -4, 12),
      j("chest", 10, -4, 15),
      j("neck", -8, 4, -15),
      j("head", -4, 0, -12),
      j("leftShoulder", 8, 10, 0),
      j("leftUpperArm", 75, 18, 15),
      j("leftLowerArm", 95, 0, 25),
      j("rightShoulder", -8, 5, 0),
      j("rightUpperArm", -35, 18, -15),
      j("rightLowerArm", 80, 0, -20),
      j("leftUpperLeg", 85, 10, -10),
      j("leftLowerLeg", 105, 0, 0),
      j("leftFoot", 15, 0, 0),
      j("rightUpperLeg", -22, 8, 10),
      j("rightLowerLeg", 55, 0, 0),
      j("rightFoot", -25, 0, 0),
    ],
  },
];
