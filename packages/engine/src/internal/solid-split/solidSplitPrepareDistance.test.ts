import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { MOTION_KEY_ZERO, roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import { solidSplitPrepareDistance } from "./solidSplitPrepareDistance";

describe("solidSplitPrepareDistance", () => {
  test("measures the signed plane distance scaled by the normal's length", () => {
    const distance = solidSplitPrepareDistance({ origin: { x: 0, y: 0, z: 1 }, normal: { x: 0, y: 0, z: 2 } });
    assert.equal(roundMotionKeyFraction(distance({ x: 5, y: -3, z: 4 })), 6);
    assert.equal(roundMotionKeyFraction(distance({ x: 5, y: -3, z: 0 })), -2);
  });

  test("decides the side of a point off the plane by less than a rounding", () => {
    // 0.1 + 0.2 rounds above 0.3 in binary64; the exact side follows the stored values.
    const distance = solidSplitPrepareDistance({ origin: { x: 0.3, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } });
    const above = distance({ x: 0.1 + 0.2, y: 0, z: 0 });
    assert.notDeepEqual(above, MOTION_KEY_ZERO);
    assert.equal(roundMotionKeyFraction(above) > 0, true);
    assert.equal(roundMotionKeyFraction(distance({ x: 0.3, y: 7, z: -7 })), 0);
  });
});
