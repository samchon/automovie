import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { worldTotalSum } from "./worldTotalSum";

describe("worldTotalSum", () => {
  test("adds left to right", () => {
    assert.equal(worldTotalSum(1), 1);
    // (1e16 + 1) + 1 rounds twice to 1e16, unlike 1e16 + (1 + 1).
    assert.equal(worldTotalSum(1e16, 1, 1), 1e16);
  });

  test("refuses the first partial sum that overflows, even if a later term would cancel it", () => {
    assert.throws(() => worldTotalSum(Number.MAX_VALUE, Number.MAX_VALUE, -Number.MAX_VALUE), /overflows binary64/);
  });
});
