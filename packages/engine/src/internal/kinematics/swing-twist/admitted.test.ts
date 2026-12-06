import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { SWING_TWIST_REACH_MARGIN as M } from "./SWING_TWIST_REACH_MARGIN";
import { admitted } from "./admitted";

describe("admitted", () => {
  test("widens the interval by the margin without a frame", () => {
    assert.deepEqual(admitted({ min: -10, max: 10 }, undefined, -180, 180), [{ low: -10 - M, high: 10 + M }]);
  });

  test("inverts a reversed frame: clinical = 20 - rig in [-10, 10] is rig in [10, 30]", () => {
    const out = admitted({ min: -10, max: 10 }, { sign: -1, neutral: 20 }, 0, 720);
    assert.equal(out.length, 2);
    for (const [index, base] of [10, 370].entries()) {
      assert.ok(Math.abs(out[index]!.low - (base - M)) <= 1e-9);
      assert.ok(Math.abs(out[index]!.high - (base + 20 + M)) <= 1e-9);
    }
  });

  test("clips aliases to the window and admits it whole for a full turn", () => {
    assert.deepEqual(admitted({ min: -10, max: 10 }, undefined, 0, 5), [{ low: 0, high: 5 }]);
    assert.deepEqual(admitted({ min: -180, max: 180 }, undefined, -50, 50), [{ low: -50, high: 50 }]);
  });
});
