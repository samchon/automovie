import assert from "node:assert/strict";
import { test } from "node:test";

import { prepareHumanVariationDrawCell } from "./prepareHumanVariationDrawCell";

test(
  "bounds each draw at eighty percent of the distance to the nearer midpoint",
  () => {
    const cell = prepareHumanVariationDrawCell([3, 0, 1]);
    for (const [value, bound] of [
      [0.2, 0.24],
      [0.6, 0.08],
      [2.5, 0.4],
      [0.5, 0],
      [5, 0],
    ] as const)
      assert.ok(
        Math.abs(cell(value) - bound) <= 1e-12,
        `the cell of ${value} keeps ${cell(value)}, ${bound} expected`,
      );
    assert.ok(
      prepareHumanVariationDrawCell([2])(2.3) === 0,
      "an axis of one name keeps nothing",
    );
  },
);
