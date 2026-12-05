import { assert, describe, test } from "../../../../../test/src/support/unit";
import { joint, tilt } from "./humanPelvicShare";

describe("pelvic share of hip flexion", () => {
  test("shares the greater flexion symmetrically between either leading leg", () => {
    // The 35 degrees of pelvic contribution in 120 degrees of thigh elevation.
    assert.equal(tilt(24, 0), 7);
    assert.equal(tilt(0, 24), 7);
    assert.equal(tilt(48, 48), 14);
  });

  test("does not extend the opposite hip past its clinical range", () => {
    // With the opposing thigh neutral, the maximal hip extension is 17.75 degrees.
    assert.equal(tilt(96, 0), 17.75);
    assert.equal(tilt(-10, 96), 7.75);
    assert.equal(tilt(96, -17.75), 0);
    assert.equal(tilt(-4, -10), 0);
  });

  test("leaves extension intact and subtracts just the available share from flexion", () => {
    assert.equal(joint(-10), -10);
    assert.equal(joint(0), 0);
    assert.equal(joint(24), 17);
    assert.equal(joint(96), 78.25);
  });
});
