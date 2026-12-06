import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IQuadrupedRootRangeConstraint } from "./IQuadrupedRootRangeConstraint";
import { highQuadrupedScapula } from "./highQuadrupedScapula";
import { limbBoundsQuadrupedRootRange } from "./limbBoundsQuadrupedRootRange";

const BASE: IQuadrupedRootRangeConstraint = {
  attachment: { x: 0, y: 1, z: 0 },
  goal: { x: 0, y: -1, z: 0.3 },
  reach: { minimum: 0.5, maximum: 1.5 },
};

describe("limbBoundsQuadrupedRootRange", (): void => {
  test("drops the joint between its inner and outer reach above the goal", (): void => {
    const [low, high] = limbBoundsQuadrupedRootRange("leftFore", BASE);
    assert.ok(Math.abs(low - (-2 + 0.4)) < 1e-15);
    assert.ok(Math.abs(high - (-2 + Math.sqrt(2.25 - 0.09))) < 1e-15);
  });

  test("lets the joint come down to the goal's height once the goal clears the inner reach", (): void => {
    const [low] = limbBoundsQuadrupedRootRange("leftHind", { ...BASE, goal: { x: 0.6, y: -1, z: 0.3 } });
    assert.equal(low, -2);
  });

  test("is unreachable from above for a goal beyond the outer reach", (): void => {
    const [, high] = limbBoundsQuadrupedRootRange("rightFore", { ...BASE, goal: { x: 0, y: -1, z: 1.6 } });
    assert.equal(high, -Infinity);
  });

  test("lets a shoulder blade or a pelvis turn raise the upper bound", (): void => {
    const joint = { pivot: { x: 0, y: 1.5, z: -0.2 }, glenoid: { x: 0, y: 1, z: 0 } };
    const [, scapula] = limbBoundsQuadrupedRootRange("leftFore", { ...BASE, scapula: joint });
    assert.equal(scapula, highQuadrupedScapula(joint, BASE.goal, BASE.reach));
    const [, pelvis] = limbBoundsQuadrupedRootRange("leftHind", { ...BASE, pelvis: joint });
    assert.equal(pelvis, highQuadrupedScapula(joint, BASE.goal, BASE.reach, 8.2));
  });

  test("refuses a reach band that is negative, empty or reversed", (): void => {
    for (const reach of [
      { minimum: -0.1, maximum: 1 },
      { minimum: 0, maximum: 0 },
      { minimum: 1, maximum: 0.5 },
    ])
      assert.throws((): unknown => limbBoundsQuadrupedRootRange("leftFore", { ...BASE, reach }), RangeError);
  });
});
