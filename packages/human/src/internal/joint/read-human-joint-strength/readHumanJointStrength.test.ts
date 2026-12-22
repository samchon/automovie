import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { readHumanJointStrength } from "./readHumanJointStrength";

describe("readHumanJointStrength", () => {
  test("places shoulder torques on their clinical directions and sex branches", () => {
    const sample = { male: true, height: 1.8, mass: 80 };
    // Harbo's abduction and adduction regressions at 1.8 m, 80 kg and ANSUR
    // 1988's mean ages, 27.2 years for men and 26.2 for women.
    const male = readHumanJointStrength(sample, "leftUpperArm", "abduction");
    assert(male);
    assert(Math.abs(male.toMaximum - 66.672) < 1e-12);
    assert(Math.abs(male.toMinimum - 85.468) < 1e-12);
    assert.deepEqual(
      readHumanJointStrength(sample, "rightUpperArm", "abduction"),
      male,
    );
    const female = readHumanJointStrength(
      { ...sample, male: false },
      "rightUpperArm",
      "abduction",
    );
    assert(female);
    assert(Math.abs(female.toMaximum - 52.498) < 1e-12);
    assert(Math.abs(female.toMinimum - 57.97) < 1e-12);
  });

  test("uses hip torque per kilogram and reports an unsupported channel", () => {
    const sample = { male: true, height: 1.8, mass: 50 };
    const expected = { toMaximum: 33, toMinimum: 36 };
    assert.deepEqual(readHumanJointStrength(sample, "leftUpperLeg", "twist"), expected);
    assert.deepEqual(
      readHumanJointStrength({ male: false, height: 1.4, mass: 50 }, "rightUpperLeg", "twist"),
      expected,
    );
    assert.equal(readHumanJointStrength(sample, "leftHand", "abduction"), undefined);
  });

  test("clamps the negative side of a regression without changing its counterpart", () => {
    const result = readHumanJointStrength(
      { male: true, height: 0.5, mass: 50 },
      "rightFoot",
      "flexion",
    );
    assert(result);
    assert.equal(result.toMaximum, 0);
    assert(Math.abs(result.toMinimum - 106.116) < 1e-12);
  });
});
