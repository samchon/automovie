import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { writeAreaVector } from "./writeAreaVector";

describe("writeAreaVector", () => {
  test("writes (b - a) x (c - a), whose length is twice the area", () => {
    const out: Float64Array = new Float64Array(3);
    assert.equal(writeAreaVector([5, 5, 5, 0, 0, 0, 2, 0, 0, 0, 3, 0], 1, 2, 3, out), true);
    assert.deepEqual([...out], [0, 0, 6]);
    assert.equal(writeAreaVector([0, 0, 0, 2, 0, 0, 0, 3, 0], 0, 2, 1, out), true);
    assert.deepEqual([...out], [0, 0, -6]);
  });

  test("reports an overflowing edge difference or product", () => {
    const out: Float64Array = new Float64Array(3);
    const big: number = Number.MAX_VALUE;
    assert.equal(writeAreaVector([-big, 0, 0, big, 0, 0, 0, 1, 0], 0, 1, 2, out), false);
    assert.equal(writeAreaVector([0, 0, 0, 1e200, 0, 0, 0, 1e200, 0], 0, 1, 2, out), false);
  });
});
