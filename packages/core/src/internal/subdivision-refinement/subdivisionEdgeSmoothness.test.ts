import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { subdivisionEdgeSmoothness } from "./subdivisionEdgeSmoothness";

describe("subdivisionEdgeSmoothness", () => {
  test("gives a fractional sharpness s the smooth share 1 - s and a sharp edge none", () => {
    assert.deepEqual([0, 0.25, 1, 3].map(subdivisionEdgeSmoothness), [1, 0.75, 0, 0]);
  });
});
