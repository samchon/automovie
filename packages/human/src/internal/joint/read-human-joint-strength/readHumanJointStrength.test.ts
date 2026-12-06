import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readHumanJointStrength } from "./readHumanJointStrength";

describe("readHumanJointStrength", () => {
  test("places shoulder torques on their clinical directions and sex branches", () => {
    const sample = { male: true, height: 1.8, mass: 80 };
    // Harbo's abduction and adduction regressions at 40 years, 1.8 m and 80 kg.
    const male = readHumanJointStrength(sample, "leftUpperArm", "abduction");
    assert(male);
    assert(Math.abs(male.toMaximum - 63.6) < 1e-12);
    assert(Math.abs(male.toMinimum - 84.7) < 1e-12);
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
    assert(Math.abs(female.toMaximum - 49.6) < 1e-12);
    assert(Math.abs(female.toMinimum - 55.9) < 1e-12);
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
    assert(Math.abs(result.toMinimum - 96.9) < 1e-12);
  });
});
