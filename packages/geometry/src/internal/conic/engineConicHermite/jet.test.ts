import assert from "node:assert/strict";
import { test } from "vitest";

import { create } from "./create";
import { jet } from "./jet";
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

test("reads the rational cubic's point and its first two derivatives", (): void => {
  const patch = patchOf();
  // A short step for the first difference; a longer one keeps the second difference above rounding.
  const h: number = 1e-4;
  const k: number = 1e-3;
  for (const t of [0.2, 0.5, 0.8]) {
    const value = jet(patch, t);
    const [x0, y0] = cubic(patch, t - h);
    const [x, y] = cubic(patch, t);
    const [x1, y1] = cubic(patch, t + h);
    const [xa, ya] = cubic(patch, t - k);
    const [xb, yb] = cubic(patch, t + k);
    const scale: number = patch.height;
    assert.ok(Math.abs(value[0] - x) < 1e-15 && Math.abs(value[1] - y) < 1e-15, `point ${t}`);
    assert.ok(Math.abs(value[2] - (x1 - x0) / (2 * h)) < 1e-6 * scale && Math.abs(value[3] - (y1 - y0) / (2 * h)) < 1e-6 * scale, `first ${t}`);
    assert.ok(Math.abs(value[4] - (xb - 2 * x + xa) / (k * k)) < 1e-4 * scale && Math.abs(value[5] - (yb - 2 * y + ya) / (k * k)) < 1e-4 * scale, `second ${t}`);
  }
});

test("starts square to the first extent with the shared curvature", (): void => {
  const patch = patchOf();
  const [x, y, dx, dy, ddx, ddy] = jet(patch, 0);
  assert.deepEqual([x, y, dx], [2, 0, -0]);
  const kappa: number = Math.abs(dx * ddy - dy * ddx) / Math.hypot(dx, dy) ** 3;
  assert.ok(Math.abs(kappa / patch.curvature - 1) < 1e-9, `${kappa}`);
});
