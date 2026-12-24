import assert from "node:assert/strict";
import { test } from "vitest";
import type { AutoMovieHumanoidBone } from "@automovie/interface";


import { humanoidBoneOfName } from "./humanoidBoneOfName";

void test("normalizes Mixamo punctuation and preserves distinct spine slots", (): void => {
  const cases: readonly (readonly [string, AutoMovieHumanoidBone])[] = [
    ["MixamoRig: LEFT._Up-Leg", "leftUpperLeg"],
    ["mixamorigLeftArm", "leftUpperArm"],
    ["Right|Toe:Base", "rightToes"],
    ["mixamorig:Spine", "spine"],
    ["mixamorig:Spine1", "chest"],
    ["mixamorig:Spine2", "upperChest"],
  ];
  for (const [input, expected] of cases)
    assert.equal(humanoidBoneOfName(input), expected, input);
});

void test("does not treat object members or unrecognised joint names as slots", (): void => {
  for (const input of ["constructor", "__proto__", "toString", "EyeLeft", "finger01", ""])
    assert.equal(humanoidBoneOfName(input), undefined, input);
});
