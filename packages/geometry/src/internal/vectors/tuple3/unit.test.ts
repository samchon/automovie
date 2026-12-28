import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { unit } from "./unit";

describe("tuple3 unit", (): void => {
  test("normalizes subnormal tuples without underflow and still returns null on overflowing norm", (): void => {
    const sub = unit([Number.MIN_VALUE, Number.MIN_VALUE, 0]);
    assert.ok(sub !== null);
    assert.ok(Math.abs(sub[0] - Math.SQRT1_2) <= 1e-15, `x=${sub[0]}`);
    assert.ok(Math.abs(sub[1] - Math.SQRT1_2) <= 1e-15, `y=${sub[1]}`);
    assert.equal(sub[2], 0);

    // Overflowing norm preserves null contract.
    assert.equal(unit([Number.MAX_VALUE, Number.MAX_VALUE, 0]), null);
    assert.equal(unit([0, 0, 0]), null);
  });
});
