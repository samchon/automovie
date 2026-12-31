import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryMatrix2 } from "./AutoMovieGeometryMatrix2";

describe("AutoMovieGeometryMatrix2", (): void => {
  test("inverse satisfies A * A^-1 = I across varied scales, signs, and off-diagonal orientations without mutating input", (): void => {
    const cases: readonly AutoMovieGeometryMatrix2.Matrix[] = [
      [[1, 0], [0, 1]],
      [[1e308, 0], [0, 1e308]],
      [[1e-200, 0], [0, 1e-200]],
      [[0, 1e200], [1e200, -1e200]],
      [[4, 7], [2, 6]],
      [[-3.5, 1.25], [0.75, -2.5]],
      [[1e-4, -3e-4], [2e-4, 5e-4]],
      [[1e4, 2e4], [-3e4, 4e4]],
    ];
    for (const m of cases) {
      const snapshot = structuredClone(m);
      const inv: AutoMovieGeometryMatrix2.MutableMatrix = AutoMovieGeometryMatrix2.inverse(m);
      assert.deepEqual(m, snapshot);
      const p00: number = m[0][0] * inv[0][0] + m[0][1] * inv[1][0];
      const p01: number = m[0][0] * inv[0][1] + m[0][1] * inv[1][1];
      const p10: number = m[1][0] * inv[0][0] + m[1][1] * inv[1][0];
      const p11: number = m[1][0] * inv[0][1] + m[1][1] * inv[1][1];
      assert.ok(Math.abs(p00 - 1) < 1e-12, `p00=${p00}`);
      assert.ok(Math.abs(p01) < 1e-12, `p01=${p01}`);
      assert.ok(Math.abs(p10) < 1e-12, `p10=${p10}`);
      assert.ok(Math.abs(p11 - 1) < 1e-12, `p11=${p11}`);
    }
  });

  test("inverse keeps a determinant lost when both products round to one", () => {
    const d = 2 ** -27;
    const inv = AutoMovieGeometryMatrix2.inverse([[1 + d, 1], [1, 1 - d]]);
    const factor = -(2 ** 54);
    assert.deepEqual(inv, [[factor * (1 - d), -factor], [-factor, factor * (1 + d)]]);
  });

  test("inverse yields nonfinite entries for singular matrices as contracted", (): void => {
    const singular: AutoMovieGeometryMatrix2.MutableMatrix = AutoMovieGeometryMatrix2.inverse([
      [2, 4],
      [1, 2],
    ]);
    assert.ok(!Number.isFinite(singular[0][0]) || !Number.isFinite(singular[1][1]));
  });
});
