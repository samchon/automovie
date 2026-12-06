import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { formatAnimationLightPointer } from "./formatAnimationLightPointer";

describe("formatAnimationLightPointer", () => {
  test("points at a light's property with the light id escaped", () => {
    assert.equal(formatAnimationLightPointer("key", "intensity"), "/lights/key/intensity");
    assert.equal(formatAnimationLightPointer("rig/key~1", "intensity"), "/lights/rig~1key~01/intensity");
  });
});
