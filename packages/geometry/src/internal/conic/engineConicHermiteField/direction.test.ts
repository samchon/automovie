import assert from "node:assert/strict";
import { test } from "vitest";

import { create } from "../engineConicHermite/create";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { direction } from "./direction";
import { projective } from "./projective";
import type { IAutoMovieConicHermite } from "../../../geometry/curve/IAutoMovieConicHermite";

// A G2 end of the quarter a = 2, b = 3, shoulder 1/2 (weight 1, own curvature 1/9) at shared curvature 1/20.
function patchOf(): IAutoMovieConicHermite.IPatch {
  const made = create(2, 3, 0.5, 0.05);
  if (!made.success || made.value === null) throw new Error("fixture end was not prepared");
  return made.value;
}

// The normalized rational cubic (X, Y) by homogeneous de Casteljau.
function normalized(patch: IAutoMovieConicHermite.IPatch, t: number): [number, number] {
  let row: number[][] = patch.points.map((p: readonly [number, number], i: number): number[] => [
    p[0] * patch.weights[i]!,
    p[1] * patch.weights[i]!,
    patch.weights[i]!,
  ]);
  while (row.length > 1)
    row = row.slice(1).map((q: number[], i: number): number[] => q.map((v: number, k: number): number => (1 - t) * row[i]![k]! + t * v));
  const [X, Y, W] = row[0]!;
  return [X! / W!, Y! / W!];
}

test("starts square to the first extent and ends along the last control edge", (): void => {
  const patch = patchOf();
  const first = direction(NUMBER, patch, { point: [2, 0], logs: [] }, "first");
  assert.deepEqual(first.tangent, [0, 1]);
  // The first edge runs (0, height (p1y - p0y)).
  assert.ok(Math.abs(first.logSpeed - Math.log(patch.height * patch.points[1]![1])) < 1e-15);
  const last = direction(NUMBER, patch, { point: [0, 0], logs: [] }, "last");
  const dx: number = patch.deficit * (patch.points[3]![0] - patch.points[2]![0]);
  const dy: number = patch.height * (patch.points[3]![1] - patch.points[2]![1]);
  assert.ok(Math.abs(last.tangent[0] + dx / Math.hypot(dx, dy)) < 1e-15);
  assert.ok(Math.abs(last.tangent[1] - dy / Math.hypot(dx, dy)) < 1e-15);
});

test("reads the interior unit tangent along the cubic's derivative", (): void => {
  const patch = patchOf();
  const logs: number[] = patch.weights.map(Math.log);
  const h: number = 1e-5;
  for (const clock of [-1, 0, 1.5]) {
    const t: number = 1 / (1 + Math.exp(-clock));
    const reading = projective(NUMBER, patch, logs, clock);
    const { tangent } = direction(NUMBER, patch, reading, "interior");
    // Difference the normalized cubic: the mapped point keeps the extent, which cancels.
    const [X0, Y0] = normalized(patch, t - h);
    const [X1, Y1] = normalized(patch, t + h);
    const [dx, dy] = [-patch.deficit * (X1 - X0), patch.height * (Y1 - Y0)];
    const length: number = Math.hypot(dx, dy);
    assert.ok(Math.abs(Math.hypot(...tangent) - 1) < 1e-15);
    assert.ok(Math.abs(tangent[0] - dx / length) < 1e-8 && Math.abs(tangent[1] - dy / length) < 1e-8, `${clock}: ${tangent} vs ${dx / length},${dy / length}`);
  }
});
