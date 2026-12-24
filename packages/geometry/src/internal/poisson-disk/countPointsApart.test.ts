import assert from "node:assert/strict";
import { test } from "vitest";

import { countPointsApart } from "./countPointsApart";

test("holds what a point, a row and a square lattice hold", () => {
  assert.equal(countPointsApart(0, 0, 1), 1);
  assert.equal(countPointsApart(3, 0, 1), 4);
  // A lattice of 11 x 11 stands one apart in a square of ten.
  assert.ok(countPointsApart(10, 10, 1) >= 121);
  // Rows of a triangular lattice sqrt(3)/2 apart hold 12 rows of 10 or 11.
  assert.ok(countPointsApart(10, 11 * Math.sqrt(3) / 2, 1) >= 126);
});
