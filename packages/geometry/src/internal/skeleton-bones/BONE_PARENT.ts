import { BONE_INDEX } from "./BONE_INDEX";
import { BONE_NAMES } from "./BONE_NAMES";

const LIMB: Readonly<Partial<Record<string, string>>> = {
  neck: "upperChest",
  leftEye: "head",
  rightEye: "head",
  jaw: "head",
  leftShoulder: "upperChest",
  rightShoulder: "upperChest",
  leftUpperLeg: "hips",
  rightUpperLeg: "hips",
  leftThumbMetacarpal: "leftHand",
  leftIndexProximal: "leftHand",
  leftMiddleProximal: "leftHand",
  leftRingProximal: "leftHand",
  leftLittleProximal: "leftHand",
  rightThumbMetacarpal: "rightHand",
  rightIndexProximal: "rightHand",
  rightMiddleProximal: "rightHand",
  rightRingProximal: "rightHand",
  rightLittleProximal: "rightHand",
};

/**
 * The index of each humanoid bone's parent, at the bone's index; -1 at the
 * hips. A parent always has the lower index.
 *
 * A rig may leave out an optional bone. Its children then hang on the nearest
 * bone above that the rig has.
 *
 * @reference VRM Consortium, "VRMC_vrm 1.0", `humanoid.md`, the parent columns; https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_vrm-1.0/humanoid.md
 */
export const BONE_PARENT: readonly number[] = BONE_NAMES.map(
  (bone: string, index: number): number => {
    const parent: string | undefined = LIMB[bone];
    // Within a limb the index runs from its root to its tip.
    return parent === undefined ? index - 1 : BONE_INDEX[parent];
  },
);
