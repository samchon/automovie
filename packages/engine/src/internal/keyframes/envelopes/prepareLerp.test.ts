import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareLerp } from "./prepareLerp";

describe("prepareLerp", () => {
  test("interpolates and extrapolates ordinary values and returns the exact end", () => {
    assert.deepEqual([0, 0.25, 1.5].map(prepareLerp(2, 6)), [2, 3, 8]);
    // (1 - 1) * -1e16 is -0, so the end is exactly 1, not 1e16 - 1e16 + 1.
    assert.equal(prepareLerp(-1e16, 1)(1), 1);
    assert.equal(prepareLerp(-1e16, 1)(0), -1e16);
  });
});
