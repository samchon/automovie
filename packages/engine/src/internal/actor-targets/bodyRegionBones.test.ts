import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bodyRegionBones } from "./bodyRegionBones";

describe("bodyRegionBones", (): void => {
  test("lists the look-at bones for the head and none for the face", (): void => {
    assert.deepEqual(bodyRegionBones("head"), ["neck", "head", "leftEye", "rightEye", "jaw"]);
    assert.deepEqual(bodyRegionBones("face"), []);
  });

  test("covers each bone of the lower, upper and head regions once in the full body", (): void => {
    const full = bodyRegionBones("fullBody");
    const parts = [...bodyRegionBones("lowerBody"), ...bodyRegionBones("upperBody"), ...bodyRegionBones("head")];
    assert.deepEqual(full, parts);
    assert.equal(new Set(full).size, full.length);
    assert.ok(bodyRegionBones("lowerBody").includes("hips"));
    assert.ok(!bodyRegionBones("upperBody").includes("hips"));
  });
});
