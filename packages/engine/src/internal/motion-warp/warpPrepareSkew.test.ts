import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { warpPrepareSkew } from "./warpPrepareSkew";

describe("warpPrepareSkew", () => {
  test("weights by cumulative chord length, not by time", () => {
    // Travels 3 m in the first second and 1 m in the second.
    const path = (t: number) => ({ x: t <= 1 ? 3 * t : 3 + (t - 1), y: 0, z: 0 });
    const skew = warpPrepareSkew(path, 0, 2, 1);
    assert.equal(skew(0), 0);
    assert.equal(skew(1), 0.75);
    assert.equal(skew(0.5), 0.375);
    assert.equal(skew(1.5), 0.875);
    assert.equal(skew(2), 1);
  });
  test("clamps outside the window", () => {
    const skew = warpPrepareSkew((t: number) => ({ x: t, y: 0, z: 0 }), 1, 2, 0.25);
    assert.equal(skew(-1), 0);
    assert.equal(skew(9), 1);
  });
  test("falls back to the minimum-jerk share for a path that never moves", () => {
    const skew = warpPrepareSkew(() => ({ x: 1, y: 1, z: 1 }), 0, 2, 0.5);
    assert.equal(skew(1), 0.5);
    assert.ok(Math.abs(skew(0.5) - (10 / 64 - 15 / 256 + 6 / 1024)) < 1e-15);
  });
  test("refuses a window that does not advance and a step that is not positive", () => {
    assert.throws(() => warpPrepareSkew(() => ({ x: 0, y: 0, z: 0 }), 1, 1, 0.1));
    assert.throws(() => warpPrepareSkew(() => ({ x: 0, y: 0, z: 0 }), 0, 1, 0));
  });
});
