import assert from "node:assert/strict";
import { test } from "vitest";

import { scatteredBlocks } from "./scatteredBlocks";

test("one reach separates consecutive pairs, preserving interleaved pivot order", () => {
  for (const n of [4, 8]) {
    const places = Array.from({ length: n }, (_, i) => [0, 3 * Math.floor(i / 2) + i % 2]);
    const ends = Array.from({ length: n / 2 }, (_, i) => 2 * i + 2);
    assert.deepEqual(scatteredBlocks(places, 2), ends);
    assert.deepEqual(scatteredBlocks(places.reverse(), 2), ends);
    assert.deepEqual(scatteredBlocks(places, 2 + 1e-12), [n]);
  }
  assert.deepEqual(scatteredBlocks([[0], [4], [1], [5]], 2), [4]);
});
