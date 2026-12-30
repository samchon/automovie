import assert from "node:assert/strict";
import { test } from "vitest";

import { findRowByPlace } from "./findRowByPlace";

test("ascending and descending rails keep the first interior address of an equal station", () => {
  for (const sign of [1, -1]) {
    const places = [1, 2, 2, 2, 4, 7, 7].map((x) => x * sign);
    for (const [place, row] of [[0, 0], [1, 0], [1.5, 0.5], [2, 1], [3, 3.5], [6, 4 + 2 / 3], [7, 6], [9, 6]] as const)
      assert.equal(findRowByPlace(places, sign * place), row);
  }
});
