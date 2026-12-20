import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanFeatureCurves } from "./prepareHumanFeatureCurves";

// A faceted opening. Vertex 7 coincides with 0 on a separate sheet.
const vertices: number[][] = [
  [-2, 0, 0], [-1, 1, 0], [1, 1, 0], [2, 0, 0],
  [1, -1, 0], [-1, -1, 0], [0, 0, 1], [-2, 0, 0],
];
const triangles: number[][] = [
  [0, 1, 6], [1, 2, 6], [2, 3, 6], [3, 4, 6], [4, 5, 6], [5, 0, 6],
];
const labels: prepareHumanFeatureCurves.IFeature[] = [
  { name: "a", definition: { type: "landmark" }, vertexIds: [0] },
  { name: "b", definition: { type: "landmark" }, vertexIds: [3] },
  { name: "c", definition: { type: "landmark" }, vertexIds: [5] },
  { name: "seam", definition: { type: "landmark" }, vertexIds: [7] },
  { name: "upper", definition: { type: "curve", start: "a", end: "b" }, vertexIds: [2, 0, 3, 1] },
  { name: "lower", definition: { type: "curve", start: "a", end: "b" }, vertexIds: [4, 5] },
  { name: "partial", definition: { type: "curve", start: "c", end: "b" }, vertexIds: [4] },
];

test("only connected endpoint-labelled spans close a facial opening", (): void => {
  const trace = prepareHumanFeatureCurves(vertices, triangles, labels);
  assert.deepEqual(trace([{ name: "upper" }], false), [0, 1, 2, 3]);
  assert.deepEqual(trace([{ name: "upper" }, { name: "lower", reverse: true }], true), [0, 1, 2, 3, 4, 5]);
  // An edge from c to a exists, but the observation never selected it.
  assert.throws(() => trace([{ name: "upper" }, { name: "partial", reverse: true }], true), /closure/);
  assert.throws(() => trace([{ name: "upper" }, { name: "lower" }], true), /connecting/);
});

test("curve tracing refuses branches, missing landmarks and detached seam aliases", (): void => {
  const trace = prepareHumanFeatureCurves(vertices, triangles, [
    ...labels,
    { name: "branch", definition: { type: "curve", start: "a", end: "b" }, vertexIds: [1, 2, 6] },
    { name: "gap", definition: { type: "curve", start: "a", end: "b" }, vertexIds: [1, 2, 7] },
    { name: "split", definition: { type: "curve", start: "seam", end: "b" }, vertexIds: [1, 2] },
    { name: "unknown", definition: { type: "curve", end: "b" }, vertexIds: [1, 2] },
  ]);
  assert.throws(() => trace([{ name: "branch" }], false), /ambiguous/);
  assert.throws(() => trace([{ name: "gap" }], false), /detached/);
  assert.throws(() => trace([{ name: "split" }], false), /incomplete/);
  assert.throws(() => trace([{ name: "unknown" }], false), /endpoint/);
});
