import assert from "node:assert/strict";
import { test } from "vitest";
import { buildingPointMatches } from "./buildingPointMatches";

test("matches a planar point to the building point with the same X and Z", (): void => {
  assert.equal(buildingPointMatches({ x: 1, y: 2 }, { x: 1, z: 2 }), true);
});

test("rejects a point that differs in either coordinate or swaps them", (): void => {
  assert.equal(buildingPointMatches({ x: 1, y: 2 }, { x: 1, z: 2.0000001 }), false);
  assert.equal(buildingPointMatches({ x: 1, y: 2 }, { x: 0, z: 2 }), false);
  assert.equal(buildingPointMatches({ x: 1, y: 2 }, { x: 2, z: 1 }), false);
});
