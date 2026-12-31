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

test("scatters welded vertices in place and skips source tracking and wanted scans when unneeded", () => {
  for (const repCount of [32, 64]) {
    // Every representative has a welded duplicate at index `repCount + r`.
    const total: number = 2 * repCount;
    const rawSame: Int32Array = new Int32Array(total);
    for (let r: number = 0; r < repCount; ++r) {
      rawSame[r] = r;
      rawSame[repCount + r] = r;
    }
    const neighbors: number[] = [];
    const offsets: number[] = [0];
    for (let v: number = 0; v < total; ++v) {
      if (v < repCount) {
        if (v > 0) neighbors.push(v - 1);
        if (v + 1 < repCount) neighbors.push(v + 1);
      }
      offsets.push(neighbors.length);
    }
    const weights: Float64Array = Float64Array.from(neighbors, () => 1);

    let sameReads: number = 0;
    const trackedSame: Int32Array = new Proxy(rawSame, {
      get(target, prop) {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++sameReads;
        return Reflect.get(target, prop) as unknown;
      },
    });
    const links: ILoftLinks = {
      same: trackedSame,
      offsets: Int32Array.from(offsets),
      neighbors: Int32Array.from(neighbors),
      weights,
    };

    // Welded tie: both representative 0 and duplicate `repCount` have start = 0;
    // strict `<` preserves first-winner `0` (and duplicate at `repCount - 1` has start 1.5 vs 2.0 on rep).
    const start = (v: number): number =>
      v === 0 || v === repCount
        ? 0
        : v === repCount - 1
          ? 2.0
          : v === total - 1
            ? 1.5
            : Infinity;

    sameReads = 0;
    const withFrom = measureLoftWays(links, start, { wanted: (v) => v === 4, enough: 10 });
    const readsWithWanted: number = sameReads;

    sameReads = 0;
    const distanceOnly = measureLoftWays(links, start, { trackFrom: false });
    const readsWithoutWanted: number = sameReads;

    // Skipping wanted saves one full O(total) scan over `same`.
    assert.equal(readsWithWanted, 3 * total);
    assert.equal(readsWithoutWanted, 2 * total);
    assert.equal(distanceOnly.from.length, 0);

    // First-winner tie preservation and exact welded scatter for both representatives and duplicates.
    assert.equal(withFrom.from[0], 0);
    assert.equal(withFrom.from[repCount], 0);
    assert.equal(withFrom.from[4], 0);
    assert.equal(withFrom.from[repCount + 4], 0);

    const fullTracked = measureLoftWays(links, start);
    assert.deepEqual(distanceOnly.ways, fullTracked.ways);
    assert.equal(fullTracked.ways[repCount - 1], 1.5);
    assert.equal(fullTracked.ways[total - 1], 1.5);
    assert.equal(fullTracked.from[repCount - 1], total - 1);
    assert.equal(fullTracked.from[total - 1], total - 1);
  }
});
