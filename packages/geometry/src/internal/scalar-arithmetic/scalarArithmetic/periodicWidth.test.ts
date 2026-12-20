import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { periodicWidth } from "./periodicWidth";

describe("periodicWidth", () => {
  test("measures each gap to the next knot and the last one around the period", () => {
    // Knots 0, 1, 3 on a period of 4: gaps 1, 2 and 4 - 3 + 0.
    assert.deepEqual([0, 1, 2].map((index: number): number => periodicWidth([0, 1, 3], 3, 4, index)), [1, 2, 1]);
  });
});
