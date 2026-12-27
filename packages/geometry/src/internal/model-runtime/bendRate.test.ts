import assert from "node:assert/strict";
import { test } from "vitest";

import { bendRate } from "./bendRate";

const links = [-1, 0, 1].map((x) => ({ x, y: 0, z: 0 }));
const axis = { x: 0, y: 0, z: 1 };

test("one metre of chord travel turns a unit link by sixty degrees on either side", (): void => {
  for (const held of [0, 1] as const)
    assert.ok(Math.abs(bendRate(links, [0, 1], axis, held, 1) - 60) < 1e-9);
  // The bisector holds both links at half the hinge angle.
  assert.ok(Math.abs(bendRate(links, [0, 1], axis, { hinge: 1 }, 1) - 120) < 1e-9);
  assert.ok(Math.abs(bendRate(links, [0, -2], axis, { hinge: 1 }, 1) - 60) < 1e-9);
  // Both ends held measures only the height of the middle point.
  assert.ok(Math.abs(bendRate(links, [0, 1], axis, "both", 0.5) - 60) < 1e-9);
});

test("refuses coincident ends, a rigid chain and an unreachable travel", (): void => {
  assert.throws(() => bendRate([links[0]!, links[1]!, links[0]!], [0, 1], axis, "both", 1), /apart/u);
  assert.throws(() => bendRate(links, [0, 0], axis, 0, 1), /one link/u);
  assert.throws(() => bendRate(links, [0, 1], axis, 0, 2 + 2 * Number.EPSILON), /too short/u);
});
