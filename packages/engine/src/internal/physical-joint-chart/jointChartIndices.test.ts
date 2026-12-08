import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { jointChartIndices } from "./jointChartIndices";

describe("jointChartIndices", () => {
  test("indexes each axis of the order", () => {
    assert.deepEqual(jointChartIndices(["x", "y", "z"]), [0, 1, 2]);
    assert.deepEqual(jointChartIndices(["z", "x", "y"]), [2, 0, 1]);
  });

  test("refuses a repeated axis or a short order", () => {
    assert.throws(() => jointChartIndices(["x", "x", "z"]), /three distinct axes/);
    assert.throws(() => jointChartIndices(["x", "y"]), /three distinct axes/);
  });
});
