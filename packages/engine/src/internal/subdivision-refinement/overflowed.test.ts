import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { overflowed } from "./overflowed";

describe("overflowed", () => {
  test("passes finite sums and refuses overflow", () => {
    overflowed(Number.MAX_VALUE);
    overflowed(-0);
    assert.throws(() => overflowed(Infinity), /must remain finite/);
    assert.throws(() => overflowed(-Infinity), /must remain finite/);
  });
});
