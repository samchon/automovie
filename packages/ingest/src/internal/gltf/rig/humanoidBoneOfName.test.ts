import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { humanoidBoneOfName } from "./humanoidBoneOfName";

void test("normalizes Mixamo punctuation and preserves distinct Unreal spine slots", () => {
  const cases: readonly (readonly [string, AutoMovieHumanoidBone])[] = [
    ["MixamoRig: LEFT._Up-Leg", "leftUpperLeg"],
    ["mixamorigLeftArm", "leftUpperArm"],
    ["Right|Toe:Base", "rightToes"],
    ["spine_01", "spine"],
    ["spine_02", "chest"],
    ["spine_03", "upperChest"],
  ];
  for (const [input, expected] of cases)
    assert.equal(humanoidBoneOfName(input), expected, input);
});

void test("does not treat object members or unrecognised joint names as slots", () => {
  for (const input of ["constructor", "__proto__", "toString", "EyeLeft", "finger01", ""])
    assert.equal(humanoidBoneOfName(input), undefined, input);
});
