import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { usableSpan } from "./usableSpan";

describe("usableSpan", (): void => {
  test("returns the signed width, halving both ends when it overflows", (): void => {
    assert.equal(usableSpan(1, 4), 3);
    assert.equal(usableSpan(4, 1), -3);
    assert.equal(usableSpan(-Number.MAX_VALUE, Number.MAX_VALUE), Number.MAX_VALUE);
  });
});
