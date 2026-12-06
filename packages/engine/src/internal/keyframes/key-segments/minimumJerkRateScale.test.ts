import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { minimumJerkRateScale } from "./minimumJerkRateScale";

describe("minimumJerkRateScale", () => {
  test("reads 16u²(1 - u)², one at the midpoint and zero at both ends", () => {
    assert.deepEqual([0, 0.25, 0.5, 0.75, 1].map(minimumJerkRateScale), [0, 0.5625, 1, 0.5625, 0]);
  });
});
