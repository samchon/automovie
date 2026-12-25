import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { DEFAULT_HUMANOID_ROM } from "./DEFAULT_HUMANOID_ROM";
import { humanJointLimits } from "./humanJointLimits";

describe("the ranges of the joints of one person", (): void => {
  test("are the usual ones where nothing is stated", (): void => {
    assert.equal(humanJointLimits(), DEFAULT_HUMANOID_ROM);
    assert.equal(humanJointLimits([]), DEFAULT_HUMANOID_ROM);
  });

  test("change on the stated side and axis alone", (): void => {
    const limits = humanJointLimits([{ joint: "leftLowerLeg", flexion: { min: 0, max: 90 } }]);
    const usual = DEFAULT_HUMANOID_ROM.leftLowerLeg!;
    assert.deepEqual(limits.leftLowerLeg!.flexion, { min: 0, max: 90 });
    assert.deepEqual(limits.leftLowerLeg!.twist, usual.twist);
    assert.equal(limits.rightLowerLeg, DEFAULT_HUMANOID_ROM.rightLowerLeg);
  });

  test("take a stated range as the widest over all bends", (): void => {
    const usual = DEFAULT_HUMANOID_ROM.leftUpperLeg!;
    const [straight, bent] = [usual.abduction!.max, usual.abductionFlexed!.max];
    const greatest: number = Math.max(straight, bent);
    const least: number = Math.min(straight, bent);
    const at = (max: number) =>
      humanJointLimits([{ joint: "leftUpperLeg", abduction: { min: -30, max } }]).leftUpperLeg!;
    const read = (max: number): readonly number[] =>
      [at(max).abduction!.max, at(max).abductionFlexed!.max].sort((one, other) => one - other);
    // Wider: the widest end grows and the other one stays. Narrower than both: both come down to it.
    assert.deepEqual(read(greatest + 10), [least, greatest + 10].sort((one, other) => one - other));
    assert.deepEqual(read(10), [10, 10]);
  });

  test("never stop a stated angle by the limit of flexion and abduction together", (): void => {
    const { swingDeg } = humanJointLimits([{ joint: "leftUpperLeg", flexion: { min: 0, max: 140 } }]).leftUpperLeg!;
    assert.equal(swingDeg, 140);
  });
});
