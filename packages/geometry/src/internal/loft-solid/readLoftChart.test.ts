import assert from "node:assert/strict";
import { test } from "vitest";

import { readLoftChart } from "./readLoftChart";

test("the share beside a tip is that of the line which runs into it, and a seam is crossed the short way", () => {
  // Two tips with one ring of four samples between them.
  const charts: Float64Array = Float64Array.of(-1, 0, 0, 0.25, 0, 0.5, 0, 0.875, 0, 0.125, 1, 0);
  assert.deepEqual(readLoftChart(charts, 0, { vertices: [0, 1, 2], shares: [0.5, 0.25, 0.25] }), [-0.5, 0.375]);
  assert.deepEqual(readLoftChart(charts, 0, { vertices: [2, 1, 5], shares: [0.375, 0.125, 0.5] }), [0.5, 0.4375]);
  assert.deepEqual(readLoftChart(charts, 0, { vertices: [0, 1, 2], shares: [1, 0, 0] }), [-1, 0]);
  assert.deepEqual(readLoftChart(charts, 0, { vertices: [0, 3, 4], shares: [0.5, 0.25, 0.25] }), [-0.5, 1]);
  // In a ring of four sketches the last one runs on into the first.
  const ring: Float64Array = Float64Array.of(3, 0.875, 0, 0.125, 3, 0.125);
  assert.deepEqual(readLoftChart(ring, 4, { vertices: [0, 1, 2], shares: [0.5, 0.25, 0.25] }), [3.25, 1]);
});
