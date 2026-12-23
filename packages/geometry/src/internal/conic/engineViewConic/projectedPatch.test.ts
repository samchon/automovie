import assert from "node:assert/strict";
import { test } from "vitest";

import { AD } from "../engineConicFieldJet/AD";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { prepare } from "../engineConicHermite/prepare";
import { projectedPatch } from "./projectedPatch";
import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";

const jet = (value: number): IAutoMovieConicFieldJet.IJet => [value, 0.5, -0.25, 1, 0, 0];

test("projects a source patch to the scalar patch of its values", (): void => {
  const source = prepare(AD, jet(2), jet(3), jet(0.5), jet(0.05));
  const numeric = prepare(NUMBER, 2, 3, 0.5, 0.05);
  if (!source.success || source.value === null || !numeric.success || numeric.value === null) return assert.fail("no end");
  const projected = projectedPatch(AD, source.value)!;
  const close = (a: number, b: number): boolean => Math.abs(a - b) <= 1e-15 * Math.abs(b);
  for (const key of ["extent", "deficit", "height", "native", "angle", "curvature"] as const)
    assert.ok(close(projected[key], numeric.value[key]), key);
  projected.points.forEach((p, i) => assert.ok(close(p[0], numeric.value!.points[i]![0]) && close(p[1], numeric.value!.points[i]![1]), `point ${i}`));
  projected.weights.forEach((w, i) => assert.ok(close(w, numeric.value!.weights[i]!), `weight ${i}`));
});

test("keeps an absent patch absent", (): void => {
  assert.equal(projectedPatch(NUMBER, null), null);
});
