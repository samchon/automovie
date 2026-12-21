import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanArmProfiles } from "./prepareHumanArmProfiles";

const size = { depth: 10, breadth: 20 };
const zero = {
  arm: { upperArm: size, elbow: size, forearm: size, wrist: size },
  extremities: { hand: size, finger: size, foot: size, toe: size },
};
const fields = {
  ...zero,
  arm: { ...zero.arm, wrist: { depth: 12, breadth: 18 } },
};
const preset = {
  arm: [["upperArm", 10], ["elbow", 30], ["forearm", 40], ["wrist", 90]],
  armEndMm: 65,
  extremities: { hand: 110, foot: 75 },
} as const;

test("distal readings cross the wrist band with a shared value, slope and curvature", () => {
  const { armProfile, handProfile, armSites, handSites } =
    prepareHumanArmProfiles(fields, zero, preset, [[64, [1, 1]]], [[76, [1.1, 0.95]]]);
  assert.deepEqual(armSites.at(-1), [64, [1, 1]]);
  assert.deepEqual(handSites[0], [76, [1.1, 0.95]]);
  for (const station of [64, 65, 67, 70, 76])
    assert.deepEqual(armProfile.jet(station), handProfile.jet(station));
  assert.deepEqual(armProfile(70), [1.05, 0.975]);
  assert.deepEqual(handProfile(90), [1.2, 0.9]);
  assert.ok(armProfile(65)[0] < 1.01);
});

test("the original wrist hold remains when no additional distal caliper is supplied", () => {
  const { armProfile, handProfile } = prepareHumanArmProfiles(fields, zero, preset, [], []);
  assert.deepEqual(armProfile(65), [1.2, 0.9]);
  assert.deepEqual(handProfile(70), [1.2, 0.9]);
  assert.deepEqual(handProfile.jet(80).first, [0, 0]);
});
