import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import { bindPlacedMovement } from "./bindPlacedMovement";
import { rigidReader } from "./rigidReader";

test("a named movement reuses its placed clock without sampling the performance", () => {
  const body = rigidReader(undefined, 1, 3, [{ name: "arrival", time: 3 }], (x) => ({
    position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
  }))!;
  const reader = preparePerformanceReader({
    actions: [], events: [], cues: [], custody: [], contacts: [], interactions: [], simulations: [],
  }, { start: 0, end: 5 }, () => assert.fail("Unexpected playback"), undefined, {
    declarations: [], sites: new Map(),
    movements: (id) => id === "cart" ? [
      { action: "roll", body, stop: 3 }, { action: "cut", body, stop: 2 },
    ] : undefined,
  });
  const use = { root: "scene", path: ["load"], iterations: [] };
  const read = (action?: string) => bindPlacedMovement(use,
    { type: "occurrence", performer: "cart", action }, reader).value;
  assert.equal(read().success, false);
  assert.equal(read("cut").success, false);
  assert.equal(read("absent").success, false);
  const result = read("roll");
  assert.ok(result.success);
  const placed = result.value.bodies[0]!;
  assert.equal(placed.pose(2).root.position.x, 2);
  placed.instants.pop();
  assert.equal(body.instants.length, 1);
});
