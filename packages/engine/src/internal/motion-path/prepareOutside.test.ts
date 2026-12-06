import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareOutside } from "./prepareOutside";

describe("prepareOutside", () => {
  test("measures the gap to the range of a line's Bezier control values", () => {
    // 3u has control values 0, 1, 2, 3.
    const outside = prepareOutside([0, 3, 0, 0]);
    assert.equal(outside(5), 2);
    assert.equal(outside(-1), 1);
    assert.equal(outside(1.5), 0);
  });

  test("bounds a cubic by its control polygon: 3u^2 - 2u^3 has control values 0, 0, 1, 1", () => {
    const outside = prepareOutside([0, 0, 3, -2]);
    assert.ok(Math.abs(outside(1.2) - 0.2) < 1e-15);
    assert.equal(outside(0.5), 0);
  });

  test("covers a cubic whose control polygon overshoots its values: 3u - 3u^2 peaks at 3/4 under control 1", () => {
    const outside = prepareOutside([0, 3, -3, 0]);
    assert.equal(outside(1), 0);
    assert.ok(Math.abs(outside(1.5) - 0.5) < 1e-15);
  });
});
