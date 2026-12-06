import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isExternalModelProfile } from "./isExternalModelProfile";

describe("isExternalModelProfile", (): void => {
  test("recognizes each exact profile literal", (): void => {
    for (const profile of ["gltf-static-v1", "gltf-humanoid-v1", "gltf-motion-v1", "vrm-humanoid-v1"])
      assert.equal(isExternalModelProfile(profile), true);
  });

  test("rejects other spellings, inherited keys and non-strings", (): void => {
    for (const value of [null, undefined, 1, "", "toString", "GLTF-MOTION-V1", "gltf-motion-v1 ", ["gltf-motion-v1"]])
      assert.equal(isExternalModelProfile(value), false);
  });
});
