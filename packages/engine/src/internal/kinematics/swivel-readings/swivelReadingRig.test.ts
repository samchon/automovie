import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { swivelReadingRig } from "./swivelReadingRig";

describe("swivelReadingRig", () => {
  test("lifts both endpoints into the rig and orders them", () => {
    assert.deepEqual(swivelReadingRig({ min: -10, max: 30 }, undefined), [-10, 30]);
    // (clinical - neutral) * sign, with sign -1 mirroring the pair.
    assert.deepEqual(swivelReadingRig({ min: -10, max: 30 }, { sign: -1, neutral: 5 }), [-25, 15]);
  });
});
