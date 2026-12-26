/**
 * The fifteen bones every VRM humanoid declares.
 *
 * @reference [vrm-validator](https://github.com/vrm-c/vrm-validator): required humanoid bones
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
