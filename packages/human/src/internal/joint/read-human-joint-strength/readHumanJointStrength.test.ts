import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { HUMAN_BODY_ANATOMY_MEAN_AGE } from "../../body-anatomy/body-anatomy/HUMAN_BODY_ANATOMY_MEAN_AGE";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { readHumanJointStrength } from "./readHumanJointStrength";
import { readHumanLegStrength } from "./readHumanLegStrength";

describe("readHumanJointStrength", () => {
  test("places shoulder torques on their clinical directions and sex branches", () => {
    const sample = { male: true, height: 1.8, mass: 80, age: 30 };
    // Harbo's abduction and adduction regressions at 1.8 m, 80 kg and 30 years.
    const male = readHumanJointStrength(sample, "leftUpperArm", "abduction");
    assert(male);
    assert(Math.abs(male.toMaximum - 66) < 1e-12);
    assert(Math.abs(male.toMinimum - 85.3) < 1e-12);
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
    assert(Math.abs(female.toMaximum - 51.7) < 1e-12);
    assert(Math.abs(female.toMinimum - 57.4) < 1e-12);
  });

  test("gives every person of no stated age the strength of the survey's mean age, equal on both sides", () => {
    for (const { mass, params: { body: { anatomy } } } of Object.values(HUMAN_TEST_PEOPLE)) {
      const male: boolean = anatomy.sex === "male";
      const person = { male, height: anatomy.stature! / 1000, mass };
      for (const [bone, channel] of [["UpperArm", "abduction"], ["LowerArm", "flexion"], ["Hand", "flexion"], ["LowerLeg", "flexion"]] as const) {
        const strength = readHumanJointStrength(person, `left${bone}`, channel);
        assert(strength);
        assert.deepEqual(readHumanJointStrength(person, `right${bone}`, channel), strength);
        assert.deepEqual(readHumanJointStrength({ ...person, age: HUMAN_BODY_ANATOMY_MEAN_AGE[male ? 1 : 0] }, `left${bone}`, channel), strength);
        const larger = readHumanJointStrength({ ...person, height: 1.1 * person.height, mass: 1.1 * mass }, `left${bone}`, channel);
        assert(larger && larger.toMaximum >= strength.toMaximum && larger.toMinimum >= strength.toMinimum);
      }
    }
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
    // The wrist of a man of 30 years: -11.1 - 0.02 a + 12 h + 0.03 m is below
    // 0, and -6.9 - 0.07 a + 10 h + 0.21 m is not.
    const result = readHumanJointStrength(
      { male: true, height: 0.5, mass: 50, age: 30 },
      "leftHand",
      "flexion",
    );
    assert(result);
    assert.equal(result.toMinimum, 0);
    assert(Math.abs(result.toMaximum - 6.5) < 1e-12);
    for (const hand of ["leftHand", "rightHand"]) {
      const torque = readHumanJointStrength({ male: true, height: 1.8, mass: 80, age: 30 }, hand, "flexion");
      assert(torque);
      assert(nclose(torque.toMaximum, 25.8, 1e-12));
      assert(nclose(torque.toMinimum, 12.3, 1e-12));
    }
  });

  test("takes the measured age group nearest to the person, and the stated age at the arm", () => {
    const share = (age: number | undefined): number =>
      readHumanJointStrength({ male: false, height: 1.6, mass: 60, age }, "leftLowerLeg", "flexion")!.toMinimum / (1.6 * 60 * 9.81);
    for (const [age, expected] of [
      [undefined, 0.159], [22, 0.159], [39, 0.159], [40, 0.128], [60, 0.128], [65, 0.128], [66, 0.124],
    ] as const)
      assert(nclose(share(age), expected, 1e-12));
    const elbow = (age: number): number =>
      readHumanJointStrength({ male: true, height: 1.8, mass: 80, age }, "leftLowerArm", "flexion")!.toMaximum;
    assert(nclose(elbow(30) - elbow(60), 30 * 0.13, 1e-9));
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
