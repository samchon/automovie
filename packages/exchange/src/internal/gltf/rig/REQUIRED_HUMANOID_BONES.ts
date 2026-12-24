/**
 * The fifteen bones every VRM humanoid declares.
 *
 * Reference: the `req: true` members of `HumanBones.fromMap` in vrm-c's
 * `vrm-validator` at 43a0c8df20, `vrmc_vrm_humanoid.dart`.
 */
export const REQUIRED_HUMANOID_BONES: ReadonlySet<string> =
  new Set<string>([
    "hips",
    "spine",
    "head",
    "leftUpperArm",
    "leftLowerArm",
    "leftHand",
    "rightUpperArm",
    "rightLowerArm",
    "rightHand",
    "leftUpperLeg",
    "leftLowerLeg",
    "leftFoot",
    "rightUpperLeg",
    "rightLowerLeg",
    "rightFoot",
  ]);
