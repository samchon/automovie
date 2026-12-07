import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { writeRotatedVector } from "./writeRotatedVector";

describe("writeRotatedVector", () => {
  test("overwrites and returns the caller's record", () => {
    const out = { x: 9, y: 9, z: 9 };
    assert.equal(writeRotatedVector(1, 2, 3, out), out);
    assert.deepEqual(out, { x: 1, y: 2, z: 3 });
  });
});
