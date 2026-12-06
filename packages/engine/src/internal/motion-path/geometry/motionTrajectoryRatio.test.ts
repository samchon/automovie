import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { motionTrajectoryRatio } from "./motionTrajectoryRatio";

describe("motionTrajectoryRatio", () => {
  test("is zero when either factor is zero", () => {
    assert.equal(motionTrajectoryRatio(0, 5, 2), 0);
    assert.equal(motionTrajectoryRatio(5, 0, 1e-320), 0);
  });

  test("returns the ordinary quotient where everything is normal", () => {
    assert.equal(motionTrajectoryRatio(3, 4, 2), 6);
    assert.equal(motionTrajectoryRatio(0.1, 0.7, 0.3), (0.1 * 0.7) / 0.3);
  });

  test("keeps a representable result whose product underflows", () => {
    // 1e-200 squared underflows to zero, yet the exact a b / c is a itself.
    assert.equal((1e-200 * 1e-200) / 1e-200, 0);
    assert.equal(motionTrajectoryRatio(1e-200, 1e-200, 1e-200), 1e-200);
  });

  test("keeps a representable result whose product overflows", () => {
    assert.equal((1e200 * 1e200) / 1e200, Infinity);
    assert.equal(motionTrajectoryRatio(1e200, 1e200, 1e200), 1e200);
  });

  test("divides by a subnormal denominator exactly", () => {
    assert.equal(motionTrajectoryRatio(Number.MIN_VALUE, 3, Number.MIN_VALUE), 3);
  });
});
