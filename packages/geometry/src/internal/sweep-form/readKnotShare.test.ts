import assert from "node:assert/strict";
import { test } from "vitest";

import { readKnotShare } from "./readKnotShare";

test("readKnotShare finds the knot before a place and holds both ends", () => {
  const knots: number[] = [0.25, 0.5, 1];
  assert.deepEqual([0, 0.25, 0.375, 0.5, 0.75, 1, 2].map((at) => readKnotShare(knots, at)),
    [[0, 0], [0, 0], [0, 0.5], [1, 0], [1, 0.5], [2, 0], [2, 0]]);
  assert.deepEqual(readKnotShare([0.5], 0.7), [0, 0]);
});

test("readKnotShare locates a knot in logarithmic reads", () => {
  const raw: number[] = Array.from({ length: 256 }, (_, k) => k / 255);
  let reads: number = 0;
  const knots: readonly number[] = new Proxy(raw, {
    get: (target, key) => {
      if (typeof key === "string" && key !== "length") ++reads;
      return Reflect.get(target, key, target) as unknown;
    },
  });
  const [k, share] = readKnotShare(knots, 240.25 / 255);
  assert.equal(k, 240);
  assert.ok(Math.abs(share - 0.25) < 1e-12, `${share}`);
  assert.ok(reads <= 30, `expected <= 30 knot reads via binary search, got ${reads}`);
});
