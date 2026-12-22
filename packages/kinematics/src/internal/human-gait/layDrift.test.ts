import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { test } from "vitest";

import { layDrift } from "./layDrift";

test("a body bows out to alternate sides, one half sine to as many steps as strides", () => {
  // Every draw in the middle gives equal bows of half the greatest distance, the first to the right.
  const offsets = layDrift({ count: 12, across: 0.4, strides: 3, draw: () => 0.5 });
  assert.equal(offsets.length, 13);
  for (const [k, offset] of offsets.entries())
    assert.ok(nclose(offset, (Math.floor(k / 3) % 2 ? 0.2 : -0.2) * Math.sin(Math.PI * (k % 3) / 3), 1e-12), `${k}: ${offset}`);
});

test("no draw leaves the breadth, and every way starts and ends on itself", () => {
  for (const seed of [0, 0.13, 0.49, 0.77, 0.999]) for (const count of [1, 2, 5, 9, 40]) {
    let k: number = 0;
    const offsets = layDrift({ count, across: 0.3, strides: 4, draw: () => (seed + 0.618 * k++) % 1 });
    assert.equal(offsets.length, count + 1);
    assert.ok(nclose(offsets[0]!, 0, 1e-12) && offsets[count] === 0);
    // A way shorter than one bow takes its share of the breadth.
    assert.ok(offsets.every((offset) => Math.abs(offset) <= 0.3 * Math.min(1, count / 4) + 1e-12));
  }
});
