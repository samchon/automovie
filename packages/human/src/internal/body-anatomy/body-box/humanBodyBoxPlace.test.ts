import assert from "node:assert/strict";

import { test } from "vitest";

import { humanBodyBoxPlace } from "./humanBodyBoxPlace";
import { humanBodyBoxRange } from "./humanBodyBoxRange";

test("a tape just twice one caliper cannot supply a positive other caliper", (): void => {
  const likely = { breadth: 340, depth: 230, girth: 980 };
  for (const key of ["breadth", "depth"] as const) {
    const other = key === "breadth" ? "depth" : "breadth";
    for (const girth of [659, 660, 661]) {
      const placed = humanBodyBoxPlace({ breadth: undefined, depth: undefined, [key]: 330, girth }, likely);
      assert.equal(placed[key], 330);
      assert.equal(placed.girth, girth);
      const [min, max] = humanBodyBoxRange(placed.breadth, placed.depth);
      assert.ok(min < max);
      if (girth <= 660) {
        assert.equal(placed[other], likely[other]);
        assert.ok(girth < min);
      } else {
        assert.ok(placed[other] > 0);
        assert.ok(Math.abs(min - girth) < 1e-9);
      }
    }
  }
});
