import type { AutoMovieHumanoidBone } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { claimHumanoidBones } from "./claimHumanoidBones";

/** A body as [name, parent name, expected bone]. */
type Rig = readonly (readonly [string, string | null, AutoMovieHumanoidBone])[];

function claim(rig: readonly (readonly [string, string | null, ...unknown[]])[]): Map<AutoMovieHumanoidBone, number[]> {
  const names: string[] = rig.map(([name]): string => name);
  return claimHumanoidBones(
    names,
    rig.map(([, parent]): number | undefined => (parent === null ? undefined : names.indexOf(parent))),
  );
}

/** Both legs and arms below the given torso names. */
function limbs(
  hips: string,
  chest: string,
  name: (part: "shoulder" | "upperArm" | "lowerArm" | "hand" | "upperLeg" | "lowerLeg" | "foot" | "toes", side: "left" | "right") => string,
): Rig {
  return (["left", "right"] as const).flatMap((side): Rig => [
    [name("shoulder", side), chest, `${side}Shoulder`],
    [name("upperArm", side), name("shoulder", side), `${side}UpperArm`],
    [name("lowerArm", side), name("upperArm", side), `${side}LowerArm`],
    [name("hand", side), name("lowerArm", side), `${side}Hand`],
    [name("upperLeg", side), hips, `${side}UpperLeg`],
    [name("lowerLeg", side), name("upperLeg", side), `${side}LowerLeg`],
    [name("foot", side), name("lowerLeg", side), `${side}Foot`],
    [name("toes", side), name("foot", side), `${side}Toes`],
  ]);
}

// Joint names as each tool writes them, from the mapping files the tables port.
const RIGS: Record<string, Rig> = {
  Rigify: [
    ["spine", null, "hips"], ["spine.001", "spine", "spine"], ["spine.002", "spine.001", "chest"],
    ["spine.003", "spine.002", "upperChest"], ["spine.004", "spine.003", "neck"], ["spine.006", "spine.004", "head"],
    ...limbs("spine", "spine.003", (part, side): string =>
      `${{ shoulder: "shoulder", upperArm: "upper_arm", lowerArm: "forearm", hand: "hand", upperLeg: "thigh", lowerLeg: "shin", foot: "foot", toes: "toe" }[part]}.${side === "left" ? "L" : "R"}`),
  ],
  "Character Creator": [
    ["CC_Base_Hip", null, "hips"], ["CC_Base_Waist", "CC_Base_Hip", "spine"], ["CC_Base_Spine01", "CC_Base_Waist", "chest"],
    ["CC_Base_Spine02", "CC_Base_Spine01", "upperChest"], ["CC_Base_NeckTwist01", "CC_Base_Spine02", "neck"], ["CC_Base_Head", "CC_Base_NeckTwist01", "head"],
    ...limbs("CC_Base_Hip", "CC_Base_Spine02", (part, side): string =>
      `CC_Base_${side === "left" ? "L" : "R"}_${{ shoulder: "Clavicle", upperArm: "Upperarm", lowerArm: "Forearm", hand: "Hand", upperLeg: "Thigh", lowerLeg: "Calf", foot: "Foot", toes: "ToeBase" }[part]}`),
  ],
  Mixamo: [
    ["mixamorig:Hips", null, "hips"], ["mixamorig:Spine", "mixamorig:Hips", "spine"], ["mixamorig:Spine1", "mixamorig:Spine", "chest"],
    ["mixamorig:Spine2", "mixamorig:Spine1", "upperChest"], ["mixamorig:Neck", "mixamorig:Spine2", "neck"], ["mixamorig:Head", "mixamorig:Neck", "head"],
    ...limbs("mixamorig:Hips", "mixamorig:Spine2", (part, side): string =>
      `mixamorig:${side === "left" ? "Left" : "Right"}${{ shoulder: "Shoulder", upperArm: "Arm", lowerArm: "ForeArm", hand: "Hand", upperLeg: "UpLeg", lowerLeg: "Leg", foot: "Foot", toes: "ToeBase" }[part]}`),
  ],
  Unreal: [
    ["pelvis", null, "hips"], ["spine_01", "pelvis", "spine"], ["spine_02", "spine_01", "chest"],
    ["spine_03", "spine_02", "upperChest"], ["neck_01", "spine_03", "neck"], ["head", "neck_01", "head"],
    ...limbs("pelvis", "spine_03", (part, side): string =>
      `${{ shoulder: "clavicle", upperArm: "upperarm", lowerArm: "lowerarm", hand: "hand", upperLeg: "thigh", lowerLeg: "calf", foot: "foot", toes: "ball" }[part]}_${side === "left" ? "l" : "r"}`),
  ],
};

describe("claimHumanoidBones", (): void => {
  for (const [convention, rig] of Object.entries(RIGS))
    test(`reads every bone of a ${convention} rig`, (): void => {
      const claims: Map<AutoMovieHumanoidBone, number[]> = claim(rig);
      for (const [place, [name, , bone]] of rig.entries())
        assert.deepEqual(claims.get(bone), [place], name);
      assert.equal(claims.size, rig.length);
    });

  test("lists every claimant of one slot in node order", (): void => {
    assert.deepEqual(
      [...claim([["Hips", null], ["Spine", "Hips"], ["pelvis", null]])],
      [["hips", [0, 2]], ["spine", [1]]],
    );
  });

  test("a misplaced optional bone costs its convention no required point", (): void => {
    // Rigify names the hips `spine` and the spine `spine.001`, which makes two
    // required bones in order. Were the jaw between them allowed to hide the
    // hips, Rigify would keep one point and lose to every convention that reads
    // `spine` as the spine.
    assert.deepEqual(
      [...claim([["spine", null], ["jaw", "spine"], ["spine.001", "jaw"]])],
      [["hips", [0]], ["jaw", [1]], ["spine", [2]]],
    );
  });

  test("claims nothing for a rig without one required bone", (): void => {
    assert.equal(claim([["Chest", null], ["Neck", "Chest"], ["LeftShoulder", "Chest"]]).size, 0);
    assert.deepEqual([...claim([["Chest", null], ["Head", "Chest"]])], [["chest", [0]], ["head", [1]]]);
  });

  test("claims nothing for names no convention knows or nodes that cannot be bones", (): void => {
    assert.equal(claim([["lamp", null], ["shade", "lamp"]]).size, 0);
    assert.equal(claimHumanoidBones([null, null], [undefined, 0]).size, 0);
  });
});
