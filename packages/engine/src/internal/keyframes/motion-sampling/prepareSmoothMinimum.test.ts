import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSmoothMinimum } from "./prepareSmoothMinimum";

describe("prepareSmoothMinimum", () => {
  test("rounds the corner by at most a quarter width and is exact beyond the width", () => {
    const minimum = prepareSmoothMinimum(2);
    // h = (2 - |a - b|) / 2; min - h^2 * 2 / 4.
    assert.equal(minimum(0, 5), 0);
    assert.equal(minimum(3, 1), 1);
    assert.equal(minimum(1, 1), 0.5);
    assert.equal(minimum(0, 1), -0.125);
    assert.equal(minimum(1, 0), -0.125);
  });

  test("refuses a width that is not positive", () => {
    assert.throws(() => prepareSmoothMinimum(0), {
      message: "A smooth minimum needs a positive width",
    });
  });
});
