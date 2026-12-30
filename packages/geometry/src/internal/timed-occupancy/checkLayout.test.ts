import type { IAutoMovieLayoutCheck } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryLayoutCheck } from "../../space/AutoMovieGeometryLayoutCheck";

function item(id: string, x: number): IAutoMovieLayoutCheck.IItem {
  return {
    id, role: "prop", frozen: false, start: 0, end: 4,
    bounds: { min: { x, y: 0, z: 0 }, max: { x: x + 1, y: 1, z: 1 } },
  };
}

test("allowances distinguish separators inside either id and merge reversed spans", () => {
  const items = [item("a", 0), item("b\0c", 0), item("a\0b", 3), item("c", 3)];
  const allowances = [
    { a: "b\0c", b: "a", start: 2, end: 4, reason: "late" },
    { a: "a", b: "b\0c", start: 0, end: 2, reason: "early" },
  ];
  for (const order of [items, items.slice().reverse()]) {
    const result = AutoMovieGeometryLayoutCheck.check({ items: order, allowances });
    assert.ok(result.success);
    assert.deepEqual(result.value, {
      pass: false,
      blocks: [{
        a: "a\0b", b: "c", start: 0, end: 4,
        reason: "prop a\0b and prop c occupy the same place from 0 s to 4 s",
      }],
      counts: { tested: 6, skipped: 0, frozen: 0, allowed: 1 },
    });
  }
});

test("unordered intervals and box axes leave only valid occupied pairs", () => {
  const bad = item("bad", NaN);
  const result = AutoMovieGeometryLayoutCheck.check({
    items: [item("a", 0), { ...bad, start: NaN }, item("b", 0)],
    allowances: [{ a: "a", b: "b", start: 0, end: NaN, reason: "unknown" }],
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ path }) => path), [
    "$input.items[1].end", "$input.items[1].bounds.max.x", "$input.allowances[0].end",
  ]);
  assert.deepEqual(result.value.blocks.map(({ a, b, start, end }) => [a, b, start, end]),
    [["a", "b", 0, 4]]);
  assert.deepEqual(result.value.counts, { tested: 1, skipped: 0, frozen: 0, allowed: 0 });
});
