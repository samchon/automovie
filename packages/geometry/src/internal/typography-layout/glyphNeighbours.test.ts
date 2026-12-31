import assert from "node:assert/strict";
import { test } from "vitest";

import { polygonBounds } from "../planar-outline/polygonBounds";
import { glyphNeighbours } from "./glyphNeighbours";

test.each([8, 16])("one coordinate read per corner bounds %i separated contours", (count) => {
  let reads = 0;
  const rings = Array.from({ length: count }, (_, i) =>
    [0, 1, 2, 3].map((k) => ({
      get x() { ++reads; return 3 * i + Number(k === 1 || k === 2); },
      y: Number(k >= 2),
    })));
  assert.deepEqual(glyphNeighbours(rings), rings.map(() => []));
  assert.equal(reads, 4 * count);
  // Bounding both contours of each pair anew takes 4 N (N - 1) reads.
  reads = 0;
  for (let i = 0; i < count; ++i)
    for (let j = 0; j < i; ++j) {
      polygonBounds(rings[i]!);
      polygonBounds(rings[j]!);
    }
  assert.ok(reads > 4 * count);
});
