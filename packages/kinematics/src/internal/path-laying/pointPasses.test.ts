import assert from "node:assert/strict";
import { test } from "vitest";

import { pointPasses } from "./pointPasses";

test.each([64, 128])("the pass table visits each of %i retained points once in time order", (count) => {
  let reads = 0;
  const stops = Array.from({ length: count }, (_, i) => ({
    get point() { ++reads; return count - 1 - i; },
  }));
  const way = stops.map((_, i) => ({ at: i / (count - 1) }));
  const passes = new Array<number>(count).fill(1);
  pointPasses(passes, stops, way, Float64Array.from(way.map(({ at }) => at).reverse()), 1);
  assert.deepEqual(passes, way.map(({ at }) => at).reverse());
  assert.equal(reads, count);
});

test("omitted points use a preceding stop or their own clock, including a missing moment", () => {
  const stops = [{ point: null }, { point: 1 }, { point: 3 }];
  const way = [{ at: 0 }, { at: 0.3 }, { at: 1 }];
  const passes = [1, 1, 1, 1, 1];
  pointPasses(passes, stops, way, null, 0);
  assert.deepEqual(passes, [0, 0.3, 0.3, 1, 1]);
  pointPasses(passes, stops, way, Float64Array.of(-1, 3, 4, 10, Infinity), 10);
  assert.deepEqual(passes, [0, 0.3, 0.4, 1, 1]);
});
