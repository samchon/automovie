import assert from "node:assert/strict";
import { test } from "vitest";
import { buildingPlanPoint } from "./buildingPlanPoint";

test("maps building X and Z to planar X and Y", (): void => {
  assert.deepEqual(buildingPlanPoint({ x: 1.5, z: -2 }), { x: 1.5, y: -2 });
});
