import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { place } from "./place";

describe("place", () => {
  test("adds the terms to the origin in order", () => {
    assert.equal(place(1, [2, 3, -0.5]), 5.5);
    assert.equal(place(-0, []), -0);
    // Left-to-right summation: (1e16 + 1) + 1 rounds twice to 1e16.
    assert.equal(place(1e16, [1, 1]), 1e16);
  });

  test("refuses an overflowing partial sum", () => {
    assert.throws(() => place(Number.MAX_VALUE, [Number.MAX_VALUE]), /overflows/);
    assert.equal(place(Number.MAX_VALUE, [-Number.MAX_VALUE]), 0);
  });
});
