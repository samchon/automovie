import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { jointColumnDot } from "./jointColumnDot";

describe("jointColumnDot", () => {
  test("dots the axis with the three cells from the offset", () => {
    const columns: Float64Array = Float64Array.of(9, 9, 9, 1, 2, 3);
    assert.equal(jointColumnDot({ x: 4, y: -5, z: 6 }, columns, 3), 12);
  });
});
