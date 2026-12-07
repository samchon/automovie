import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { limitSubdivisionRingPoint } from "./limitSubdivisionRingPoint";

describe("limitSubdivisionRingPoint", () => {
  test("reads point i of a packed ring, wrapping past its count", () => {
    const packed: number[] = [0, 0, 0, 1, 1, 1, 2, 2, 2];
    assert.deepEqual(limitSubdivisionRingPoint(packed, 1), [1, 1, 1]);
    assert.deepEqual(limitSubdivisionRingPoint(packed, 4), [1, 1, 1]);
    assert.deepEqual(limitSubdivisionRingPoint(packed, 3), [0, 0, 0]);
  });
});
