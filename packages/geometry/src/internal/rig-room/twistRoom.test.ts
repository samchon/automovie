import assert from "node:assert/strict";
import { test } from "vitest";

import { twistRoom } from "./twistRoom";

const samples = [
  { x: -10, y: -10, range: { least: -20, most: 20 } },
  { x: 10, y: -10, range: { least: -10, most: 30 } },
  { x: 0, y: 10, range: { least: 0, most: 40 } },
];

test("interpolates twist ranges by barycentric weights at a sample centre and matches the sample at its corners", () => {
  // The centre has barycentric weights (1/4, 1/4, 1/2) on the three sample points.
  const centre = twistRoom(samples, 0, 0);
  assert.deepEqual(centre.range, { least: 0.25 * -20 + 0.25 * -10 + 0.5 * 0, most: 0.25 * 20 + 0.25 * 30 + 0.5 * 40 });
  assert.ok(Number.isFinite(centre.byX.least) && Number.isFinite(centre.byY.most));
  for (const sample of samples)
    assert.deepEqual(twistRoom(samples, sample.x, sample.y).range, sample.range);
});

test("keeps the nearest sample range beyond the samples and clamps without jumps", () => {
  const edge = twistRoom(samples, 0, -10);
  assert.deepEqual(edge.range, { least: -15, most: 25 });
  const outside = twistRoom(samples, 30, -10);
  assert.deepEqual(outside.range, { least: -10, most: 30 });
  // Far outside clamps to the same range as the nearest edge point.
  assert.deepEqual(twistRoom(samples, 1e9, -1e9).range, twistRoom(samples, 10, -10).range);
  // Repeated calls are deterministic.
  assert.deepEqual(twistRoom(samples, 3, -2), twistRoom(samples, 3, -2));
});
