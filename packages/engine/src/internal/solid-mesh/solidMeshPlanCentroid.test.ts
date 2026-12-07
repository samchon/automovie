import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { solidMeshPlanCentroid } from "./solidMeshPlanCentroid";

describe("solidMeshPlanCentroid", () => {
  test("returns the centroid of a counterclockwise triangle", () => {
    assert.deepEqual(solidMeshPlanCentroid([[0, 0], [3, 0], [0, 3]]), { success: true, value: [1, 1] });
  });

  test("refuses a clockwise or collinear triangle", () => {
    const refusal = { success: false, reason: "visibility triangle has no represented strict centroid" };
    assert.deepEqual(solidMeshPlanCentroid([[0, 0], [0, 3], [3, 0]]), refusal);
    assert.deepEqual(solidMeshPlanCentroid([[0, 0], [1, 1], [2, 2]]), refusal);
  });
});
