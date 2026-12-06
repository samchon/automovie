import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { intervalGap } from "./intervalGap";

describe("intervalGap", () => {
  test("is the signed space between apart intervals, negative on either side", () => {
    // [3, 4] lies 1 above [0, 2]; [-5, -4] lies 4 below it.
    assert.equal(intervalGap(3, 4, 0, 2), -1);
    assert.equal(intervalGap(-5, -4, 0, 2), -4);
  });

  test("is zero where the intervals overlap, nest or touch", () => {
    assert.equal(intervalGap(1, 3, 0, 2), 0);
    assert.equal(intervalGap(0.5, 1, 0, 2), 0);
    assert.equal(intervalGap(2, 3, 0, 2), 0);
    assert.equal(intervalGap(-1, 0, 0, 2), 0);
  });
});
