import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { dividesBinary64 } from "./dividesBinary64";

describe("dividesBinary64", () => {
  test("admits a finite quotient and refuses an overflowing or zero divisor", () => {
    assert.equal(dividesBinary64(6, 3), true);
    assert.equal(dividesBinary64(-Number.MAX_VALUE, 1), true);
    assert.equal(dividesBinary64(Number.MAX_VALUE, 0.5), false);
    assert.equal(dividesBinary64(1, 0), false);
    assert.equal(dividesBinary64(0, 0), false);
  });
});
