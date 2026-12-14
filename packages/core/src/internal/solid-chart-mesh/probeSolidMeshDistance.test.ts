
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { probeSolidMeshDistance } from "./probeSolidMeshDistance";

describe("probeSolidMeshDistance", () => {
  test("measures to the segment's interior and to its nearer end", () => {
    assert.equal(probeSolidMeshDistance([1, 1], [0, 0], [2, 0]), 1);
    assert.equal(probeSolidMeshDistance([3, 4], [0, 0], [2, 0]), Math.hypot(1, 4));
    assert.equal(probeSolidMeshDistance([-3, 4], [0, 0], [2, 0]), 5);
  });

  test("reads the same oblique distance from either end", () => {
    // (0.5, 2) lies 0.8 from the line through (0, 0) and (3, 4): |4 * 0.5 - 3 * 2| / 5.
    for (const [a, b] of [[[0, 0], [3, 4]], [[3, 4], [0, 0]]] as const)
      assert.ok(Math.abs(probeSolidMeshDistance([0.5, 2], a, b) - 0.8) <= 4 * Number.EPSILON);
  });

  test("returns point-to-point distance when a segment collapses to zero length", () => {
    assert.equal(probeSolidMeshDistance([3, 4], [0, 0], [0, 0]), 5);
    assert.equal(probeSolidMeshDistance([1, 2], [1, 2], [1, 2]), 0);
  });
});
