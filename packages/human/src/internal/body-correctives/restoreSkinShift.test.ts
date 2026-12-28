import assert from "node:assert/strict";
import { test } from "vitest";

import { restoreSkinShift } from "./restoreSkinShift";

test("damped inverse matches exact diagonal singular-value damping within a micron", (): void => {
  // Diagonal Jacobian diag(1, 1, sigma) has exact smallest singular value `sigma`.
  for (const sigma of [0.005, 0.02, 0.04, 0.055, 0.08, 0.5]) {
    const matrix: Float64Array = Float64Array.from([
      1, 0, 0,
      0, 1, 0,
      0, 0, sigma,
    ]);
    const out: Float64Array = new Float64Array(3);
    restoreSkinShift(matrix, 0, 0.01, -0.02, 0.05, out, 0);
    const share: number = Math.min(1, 16 * sigma);
    const damping: number = (share <= 0.5 ? 0.25 : share * (1 - share)) / 256;
    const expectedZ: number = (sigma * 0.05) / (sigma * sigma + damping);
    const expectedX: number = 0.01 / (1 + damping);
    const expectedY: number = -0.02 / (1 + damping);
    assert.ok(Math.abs(out[0]! - expectedX) < 1e-6, `sigma ${sigma} x: ${out[0]} vs ${expectedX}`);
    assert.ok(Math.abs(out[1]! - expectedY) < 1e-6, `sigma ${sigma} y: ${out[1]} vs ${expectedY}`);
    assert.ok(Math.abs(out[2]! - expectedZ) < 1e-6, `sigma ${sigma} z: ${out[2]} vs ${expectedZ}`);
  }
});
