import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILoftLinks } from "./ILoftLinks";
import { measureLoftWays } from "./measureLoftWays";

/** Vertices in one row, each at a way of one from the next. Counts how often neighbours were looked up. */
function row(count: number): { readonly links: ILoftLinks; readonly taken: Set<number> } {
  const neighbors: number[] = [];
  const offsets: number[] = [0];
  for (let v: number = 0; v < count; ++v) {
    for (const next of [v - 1, v + 1]) if (next >= 0 && next < count) neighbors.push(next);
    offsets.push(neighbors.length);
  }
  const taken: Set<number> = new Set();
  return {
    taken,
    links: {
      same: Int32Array.from({ length: count }, (_, v) => v),
      offsets: Int32Array.from(offsets),
      neighbors: Int32Array.from(neighbors),
      weights: new Proxy(Float64Array.from(neighbors, () => 1), {
        get: (list, key) => {
          if (typeof key === "string") taken.add(neighbors[Number(key)]!);
          return Reflect.get(list, key) as unknown;
        },
      }),
    },
  };
}

test("the ways that are read are found, and no way beyond them", () => {
  const { links, taken } = row(1_000);
  // The sources fill the first half. Only the three vertices after them are read.
  const start = (v: number): number => v < 500 ? 0 : Infinity;
  const { ways, from } = measureLoftWays(links, start, { wanted: (v) => v >= 500 && v < 503, enough: 0 });
  assert.deepEqual([...ways.slice(498, 503)], [0, 0, 1, 2, 3]);
  assert.deepEqual([...from.slice(500, 503)], [499, 499, 499]);
  // A look at every source is one round over the edges, and the wave goes no farther than its last reader.
  assert.ok(Math.max(...taken) <= 504, `${Math.max(...taken)}`);
  const whole = measureLoftWays(row(1_000).links, start);
  assert.deepEqual([...whole.ways.slice(500)], Array.from({ length: 500 }, (_, k) => k + 1));
});

test("ways up to a stated length are found for all, and none at or beyond the greatest one", () => {
  const start = (v: number): number => v === 0 ? 0 : v === 90 ? 2.5 : Infinity;
  const near = measureLoftWays(row(100).links, start, { wanted: (v) => v === 1, enough: 5 }).ways;
  assert.deepEqual([...near.slice(0, 5)], [0, 1, 2, 3, 4]);
  // The second source starts with a way of its own.
  assert.deepEqual([near[90], near[91]], [2.5, 3.5]);
  const short = measureLoftWays(row(100).links, start, { most: 3 }).ways;
  assert.deepEqual([short[2], short[3], short[90], short[91]], [2, Infinity, 2.5, Infinity]);
});
