import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { required } from "./required";

describe("required", () => {
  test("reads the signed end of the motion's range, degrees", () => {
    assert.equal(required("leftUpperLeg", "flexion"), 120);
    assert.equal(required("leftUpperLeg", "extension"), -30);
    assert.equal(required("rightLowerLeg", "flexion"), 150);
  });

  test("throws for a locked axis or a zero end", () => {
    // The knee has no abduction axis, and its extension ends at 0.
    assert.throws(
      () => required("leftLowerLeg", "abduction"),
      /^Error: leftLowerLeg has no abduction limit$/,
    );
    assert.throws(
      () => required("leftLowerLeg", "extension"),
      /^Error: leftLowerLeg has no extension limit$/,
    );
  });
});
