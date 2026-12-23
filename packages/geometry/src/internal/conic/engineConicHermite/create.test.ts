import assert from "node:assert/strict";
import { test } from "vitest";

import { create } from "./create";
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

test("joins the exact conic at its native parameter with the shared curvature", (): void => {
  const patch = patchOf();
  assert.equal(patch.extent, 2);
  assert.equal(patch.curvature, 0.05);
  // The end lies on (a (s^2 + 2wns) / D, b (2wns + n^2) / D) at n = native.
  const n: number = patch.native;
  const s: number = 1 - n;
  const D: number = s * s + 2 * n * s + n * n;
  const [x, y] = cubic(patch, 1);
  assert.ok(Math.abs(x - (2 * (s * s + 2 * n * s)) / D) < 1e-15);
  assert.ok(Math.abs(y - (3 * (2 * n * s + n * n)) / D) < 1e-15);
  assert.ok(Math.abs(patch.angle - Math.atan2(y, x)) < 1e-15);
});

test("prepares nothing for an equal curvature and refuses a larger shared one", (): void => {
  assert.deepEqual(create(2, 3, 0.5, 1 / 9), { success: true, value: null });
  assert.equal(create(2, 3, 0.5, 0.2).success, false);
});
