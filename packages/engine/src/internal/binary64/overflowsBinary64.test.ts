import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { overflowsBinary64 } from "./overflowsBinary64";

describe("overflowsBinary64", () => {
  test("flags only the two infinities", () => {
    assert.equal(overflowsBinary64(Number.MAX_VALUE * 2), true);
    assert.equal(overflowsBinary64(-Number.MAX_VALUE * 2), true);
    assert.equal(overflowsBinary64(Number.MAX_VALUE), false);
    assert.equal(overflowsBinary64(0), false);
  });
});
