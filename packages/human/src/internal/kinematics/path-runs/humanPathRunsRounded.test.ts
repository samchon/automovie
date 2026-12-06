import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanPathRunsRounded } from "./humanPathRunsRounded";

describe("humanPathRunsRounded", () => {
  test("gives the integrated smoothstep jet at both edges and the midpoint", () => {
    assert.deepEqual(humanPathRunsRounded(8, 10, 2), [0, 0, 0]);
    assert.deepEqual(humanPathRunsRounded(12, 10, 2), [2, 1, 0]);
    // At the middle the integral is 2w * 5/64 = 5/16, the smoothstep 1/2 and its slope 30/16 / (2w) = 15/32.
    assert.deepEqual(humanPathRunsRounded(10, 10, 2), [5 / 16, 1 / 2, 15 / 32]);
  });

  test("is the corner itself for a window of zero", () => {
    assert.deepEqual(humanPathRunsRounded(10, 10, 0), [0, 0, 0]);
    assert.deepEqual(humanPathRunsRounded(11, 10, 0), [1, 1, 0]);
  });
});
