import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { projectionSeparationGap } from "./projectionSeparationGap";

describe("projectionSeparationGap", () => {
  test("rounds the interval gap over the norm down, whichever side is higher", () => {
    for (const gap of [
      projectionSeparationGap(0, 1, 3, 4, 1),
      projectionSeparationGap(3, 4, 0, 1, 1),
      projectionSeparationGap(0, 1, 5, 6, 2),
    ]) assert.ok(gap <= 2 && gap > 2 - 1e-14, `${gap}`);
  });

  test("reads overlapping and touching intervals as no separation", () => {
    assert.equal(projectionSeparationGap(0, 2, 1, 3, 1), 0);
    assert.equal(projectionSeparationGap(0, 1, 1, 2, 1), 0);
  });
});
