import assert from "node:assert/strict";
import { test } from "vitest";

import { jet } from "../engineConicHermite/jet";
import { create } from "../engineConicHermite/create";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { projective } from "./projective";
import { ray } from "./ray";
import type { IAutoMovieConicHermite } from "../../../geometry/curve/IAutoMovieConicHermite";

// A G2 end of the quarter a = 2, b = 3, shoulder 1/2 (weight 1, own curvature 1/9) at shared curvature 1/20.
function patchOf(): IAutoMovieConicHermite.IPatch {
  const made = create(2, 3, 0.5, 0.05);
  if (!made.success || made.value === null) throw new Error("fixture end was not prepared");
  return made.value;
}

test("reads the first end with the shared curvature and its polar jet", (): void => {
  const patch = patchOf();
  const first = ray(patch, { point: [2, 0], logs: [] }, null, "first")!;
  // The natural logarithm of 1/20 is -2.99573227355399099...
  assert.equal(first.logCurvature, -2.995732273553991);
  assert.deepEqual(first.radial, [2, 0, 2 - 0.05 * 2 * 2]);
  assert.deepEqual(first.tangent, [0, 1]);
});

test("reads the interior log curvature of the cubic", (): void => {
  const patch = patchOf();
  const logs: number[] = patch.weights.map(Math.log);
  for (const clock of [-1, 0.5, 2]) {
    const t: number = 1 / (1 + Math.exp(-clock));
    const [, , dx, dy, ddx, ddy] = jet(patch, t);
    const kappa: number = Math.abs(dx * ddy - dy * ddx) / Math.hypot(dx, dy) ** 3;
    const value = ray(patch, projective(NUMBER, patch, logs, clock), clock, "interior")!;
    assert.ok(Math.abs(value.logCurvature - Math.log(kappa)) < 1e-9, `${clock}: ${value.logCurvature} vs ${Math.log(kappa)}`);
    assert.equal(value.clock, clock);
    assert.equal(value.native, null);
  }
});
