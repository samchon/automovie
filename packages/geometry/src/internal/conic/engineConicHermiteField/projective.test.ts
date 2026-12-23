import assert from "node:assert/strict";
import { test } from "vitest";

import { create } from "../engineConicHermite/create";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { projective } from "./projective";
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

test("reads the ends exactly and refuses an interior reading without a clock", (): void => {
  const patch = patchOf();
  const logs: number[] = patch.weights.map(Math.log);
  assert.deepEqual(projective(NUMBER, patch, logs, null, "first"), { point: [2, 0], logs: [] });
  assert.deepEqual(projective(NUMBER, patch, logs, null, "last"), { point: [patch.extent - patch.deficit, patch.height], logs: [] });
  assert.throws((): unknown => projective(NUMBER, patch, logs, null), /requires its log-odds clock/);
});

test("reads the cubic at t = 1 / (1 + exp(-clock)) with normalized Bernstein probabilities", (): void => {
  const patch = patchOf();
  const logs: number[] = patch.weights.map(Math.log);
  for (const clock of [-3, 0, 2.5]) {
    const reading = projective(NUMBER, patch, logs, clock);
    const [x, y] = cubic(patch, 1 / (1 + Math.exp(-clock)));
    assert.ok(Math.abs(reading.point[0] - x) < 1e-15 && Math.abs(reading.point[1] - y) < 1e-15, `${clock}`);
    const total: number = reading.logs.reduce((sum: number, log: number): number => sum + Math.exp(log), 0);
    assert.ok(Math.abs(total - 1) < 1e-15);
  }
});
