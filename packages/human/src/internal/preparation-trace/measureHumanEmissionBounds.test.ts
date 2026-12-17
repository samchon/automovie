import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanEmissionBounds } from "./IHumanEmissionBounds";
import { measureHumanEmissionBounds } from "./measureHumanEmissionBounds";

test("an orphan slot can extend a chart without changing the physical box", () => {
  const result: IHumanEmissionBounds = measureHumanEmissionBounds({
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0],
    indices: [0, 1, 2],
    owners: ["a", "b"],
    coordinates: [0, 5, 0, 0, 6, 0, 1, 7, 0, 0, -1, 0],
  });
  assert.equal(result.active, 3);
  assert.equal(result.vertices, 4);
  assert.deepEqual(result.changedOwners, ["a"]);
  assert.deepEqual(result.positions, result.activePositions);
});
