import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanPelvicShareTilt } from "./humanPelvicShareTilt";

describe("humanPelvicShareTilt", () => {
  test("shares the greater flexion symmetrically between either leading leg", () => {
    // The 35 degrees of pelvic contribution in 120 degrees of thigh elevation.
    assert.equal(humanPelvicShareTilt(24, 0), 7);
    assert.equal(humanPelvicShareTilt(0, 24), 7);
    assert.equal(humanPelvicShareTilt(48, 48), 14);
  });

  test("does not extend the opposite hip past its clinical range", () => {
    // With the opposing thigh neutral, the maximal hip extension is 17.75 degrees.
    assert.equal(humanPelvicShareTilt(96, 0), 17.75);
    assert.equal(humanPelvicShareTilt(-10, 96), 7.75);
    assert.equal(humanPelvicShareTilt(96, -17.75), 0);
    assert.equal(humanPelvicShareTilt(-4, -10), 0);
  });
});
