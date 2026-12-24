import assert from "node:assert/strict";
import { test } from "vitest";

import { create } from "./create";
import { locateReading } from "./locateReading";
import type { IAutoMovieConicHermite } from "../../../geometry/curve/IAutoMovieConicHermite";

// A G2 end of the quarter a = 2, b = 3, shoulder 1/2 (weight 1, own curvature 1/9) at shared curvature 1/20.
function patchOf(): IAutoMovieConicHermite.IPatch {
  const made = create(2, 3, 0.5, 0.05);
  if (!made.success || made.value === null) throw new Error("fixture end was not prepared");
  return made.value;
}

// The rational cubic by homogeneous de Casteljau, mapped to (extent - deficit X, height Y).
function cubic(patch: IAutoMovieConicHermite.IPatch, t: number): [number, number] {
  let row: number[][] = patch.points.map((p: readonly [number, number], i: number): number[] => [
    p[0] * patch.weights[i]!,
    p[1] * patch.weights[i]!,
    patch.weights[i]!,
  ]);
  while (row.length > 1)
    row = row.slice(1).map((q: number[], i: number): number[] => q.map((v: number, k: number): number => (1 - t) * row[i]![k]! + t * v));
  const [X, Y, W] = row[0]!;
  return [patch.extent - patch.deficit * (X! / W!), patch.height * (Y! / W!)];
}

test("reads both ends exactly and without a clock", (): void => {
  const patch = patchOf();
  assert.deepEqual(locateReading(patch, 0), { reading: { point: [2, 0], logs: [] }, clock: null, position: "first" });
  const last = locateReading(patch, patch.angle)!;
  assert.equal(last.position, "last");
  assert.deepEqual(last.reading.point, [patch.extent - patch.deficit, patch.height]);
});

test("inverts an interior angle to the cubic point on its ray", (): void => {
  const patch = patchOf();
  for (const share of [0.1, 0.5, 0.9]) {
    const angle: number = share * patch.angle;
    const found = locateReading(patch, angle)!;
    assert.equal(found.position, "interior");
    // The log-odds clock is log(t / (1 - t)) of the cubic's own parameter.
    const t: number = 1 / (1 + Math.exp(-found.clock!));
    const [x, y] = cubic(patch, t);
    assert.ok(Math.abs(Math.atan2(found.reading.point[1], found.reading.point[0]) - angle) < 1e-15);
    assert.ok(Math.abs(found.reading.point[0] - x) < 1e-13 && Math.abs(found.reading.point[1] - y) < 1e-13);
  }
});

test("refuses an angle outside the end", (): void => {
  const patch = patchOf();
  assert.equal(locateReading(patch, -1e-12), null);
  assert.equal(locateReading(patch, patch.angle * 1.01), null);
});
