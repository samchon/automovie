import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { readHumanJointStrength } from "./readHumanJointStrength";
import { readHumanLegStrength } from "./readHumanLegStrength";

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
    // The wrist of a man of 27.2 years: -11.1 - 0.02 a + 12 h + 0.03 m is below
    // 0, and -6.9 - 0.07 a + 10 h + 0.21 m is not.
    const result = readHumanJointStrength(
      { male: true, height: 0.5, mass: 50 },
      "leftHand",
      "flexion",
    );
    assert(result);
    assert.equal(result.toMaximum, 0);
    assert(Math.abs(result.toMinimum - 6.696) < 1e-12);
  });

  test("bends hip, knee and ankle with the held torque of the table over angle and speed", () => {
    for (const person of [
      { male: true, height: 1.8, mass: 80 },
      { male: false, height: 1.6, mass: 55 },
    ])
      for (const [bone, toMaximum, toMinimum] of [
        ["leftUpperLeg", "hipFlexion", "hipExtension"],
        ["rightLowerLeg", "kneeFlexion", "kneeExtension"],
        ["leftFoot", "ankleDorsiflexion", "anklePlantarflexion"],
      ] as const) {
        const held = readHumanJointStrength(person, bone, "flexion");
        assert(held);
        assert(nclose(held.toMaximum, readHumanLegStrength(person, toMaximum).most, 1e-9));
        assert(nclose(held.toMinimum, readHumanLegStrength(person, toMinimum).most, 1e-9));
      }
  });
});
