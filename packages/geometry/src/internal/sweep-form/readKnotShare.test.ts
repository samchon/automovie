import assert from "node:assert/strict";
import { test } from "vitest";

import { readKnotShare } from "./readKnotShare";

test("readKnotShare finds the knot before a place and holds both ends", () => {
  const knots: number[] = [0.25, 0.5, 1];
  assert.deepEqual([0, 0.25, 0.375, 0.5, 0.75, 1, 2].map((at) => readKnotShare(knots, at)),
    [[0, 0], [0, 0], [0, 0.5], [1, 0], [1, 0.5], [2, 0], [2, 0]]);
  assert.deepEqual(readKnotShare([0.5], 0.7), [0, 0]);
});
