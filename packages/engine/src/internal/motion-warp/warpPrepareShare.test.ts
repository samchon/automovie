import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { warpPrepareShare } from "./warpPrepareShare";

describe("warpPrepareShare", () => {
  test("runs the minimum-jerk share across the whole window", () => {
    const share = warpPrepareShare(2, 6);
    assert.equal(share(2), 0);
    assert.equal(share(4), 0.5);
    assert.equal(share(6), 1);
    const u: number = 0.75;
    assert.ok(Math.abs(share(5) - (10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5)) < 1e-15);
  });
});
