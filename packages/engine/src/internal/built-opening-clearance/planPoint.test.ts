import assert from "node:assert/strict";
import { test } from "vitest";
import { planPoint } from "./planPoint";

test("keeps world X and moves world Z into planar y, dropping height", () => {
  assert.deepEqual(planPoint({ x: 1, y: 9, z: -2 }), { x: 1, y: -2 });
});
