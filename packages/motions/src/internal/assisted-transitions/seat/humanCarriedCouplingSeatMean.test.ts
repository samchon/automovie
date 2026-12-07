import assert from "node:assert/strict";
import { test } from "vitest";
import { humanCarriedCouplingSeatMean } from "./humanCarriedCouplingSeatMean";

test("averages the seat points, and gives the origin for none", () => {
  assert.deepEqual(
    humanCarriedCouplingSeatMean([
      { x: 1, y: 0, z: 2 },
      { x: 3, y: 1, z: -2 },
    ]),
    { x: 2, y: 0.5, z: 0 },
  );
  assert.deepEqual(humanCarriedCouplingSeatMean([]), { x: 0, y: 0, z: 0 });
});
