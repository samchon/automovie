import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { chainFitReference } from "./chainFitReference";

describe("chainFitReference", () => {
  test("reads both records as rotations and articulation, weight 1 by default", () => {
    const upper = { bone: "rightUpperArm" as const, flexion: 10, abduction: 0, twist: 0 };
    const lower = { bone: "rightLowerArm" as const, flexion: 30, abduction: 0, twist: 0 };
    const reference = chainFitReference({ upper, lower });
    assert.equal(reference.upper, upper);
    assert.equal(reference.weight, 1);
    assert.deepEqual(reference.joints, { upper, lower });
    assert.equal(chainFitReference({ upper, lower, weight: 0 }).weight, 0);
  });

  test("reads no reference without one", () => {
    assert.deepEqual(chainFitReference(undefined), { upper: undefined, lower: undefined, weight: 1, joints: undefined });
  });
});
