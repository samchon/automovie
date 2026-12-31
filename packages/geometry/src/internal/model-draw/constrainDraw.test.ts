import type { IAutoMovieModelBand } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { drawModel } from "./drawModel";

const source = { type: "estimate", reason: "stock" } as const;

test("coupled rows narrow each size by what the drawn and the open ones leave", (): void => {
  const names = ["a", "b", "c", "d", "e"] as const;
  const result = drawModel({
    family: "frame", unseeded: "midpoint",
    units: Object.fromEntries(names.map((name) => [name, "m"] as const)),
    bands: Object.fromEntries(names.map((name) => [name, { unit: "m", minimum: 1, maximum: 3, source }] as const)),
    constraints: [
      { terms: { a: 2, b: -1, c: 0.5, d: -4, e: 1 }, maximum: -10, reason: "balance" },
      { terms: { a: 1, b: 1, c: 1, d: 1, e: 1 }, minimum: 9.375, reason: "length" },
    ],
  });
  assert.ok(result.success);
  // Every number is dyadic, so the middles of the ranges left are exact: a to 1.75, b from
  // 2.25, c to 1.75, d from 2.953125, and e from 1.0234375 by the length to 1.09375 by the balance.
  assert.deepEqual(result.value.dimensions, { a: 1.375, b: 2.625, c: 1.375, d: 2.9765625, e: 1.05859375 });
});

test("a long row reads its bands a fixed number of times for each size", (): void => {
  let reads: number = 0;
  for (const count of [32, 64]) {
    const names: readonly string[] = Array.from({ length: count }, (_, i) => `s${String(i).padStart(2, "0")}`);
    const bands: Readonly<Record<string, IAutoMovieModelBand>> = Object.fromEntries(names.map((name) => [name, {
      unit: "m" as const,
      get minimum(): number {
        ++reads;
        return 1;
      },
      maximum: 3,
      source,
    }]));
    const most: number = 1.5 * count;
    reads = 0;
    const result = drawModel({
      family: "row", unseeded: "midpoint", units: Object.fromEntries(names.map((name) => [name, "m"] as const)), bands,
      constraints: [{ terms: Object.fromEntries(names.map((name) => [name, 1])), maximum: most, reason: "length" }],
    });
    const prepared: number = reads;
    assert.ok(result.success);

    // The same draw with the open sizes summed again for each one.
    reads = 0;
    const drawn: Record<string, number> = {};
    let spent: number = 0;
    names.forEach((name, index) => {
      let open: number = 0;
      for (const other of names.slice(index + 1)) open += bands[other]!.minimum;
      const least: number = bands[name]!.minimum;
      drawn[name] = (least + Math.min(bands[name]!.maximum, most - spent - open)) / 2;
      spent += drawn[name];
    });
    assert.deepEqual(result.value.dimensions, drawn);
    // Five readings check and copy a band, and three serve the two sums and the range.
    const bound: number = 8 * count;
    assert.ok(prepared <= bound, `${prepared} readings of ${count} bands`);
    assert.ok(reads > bound);
  }
});
