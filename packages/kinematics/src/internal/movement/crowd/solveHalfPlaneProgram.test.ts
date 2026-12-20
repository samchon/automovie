import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSolveHalfPlaneProgram } from "@automovie/interface";

import { solveHalfPlaneProgram } from "./solveHalfPlaneProgram";

describe("solveHalfPlaneProgram", () => {
  const up: IAutoMovieSolveHalfPlaneProgram.ILine = { point: { x: 1, y: 0 }, direction: { x: 0, y: 1 } };

  test("returns the feasible point nearest the preferred one", () => {
    // x <= 1 keeps (2, 0.5) at (1, 0.5).
    assert.deepEqual(solveHalfPlaneProgram([up], 5, { x: 2, y: 0.5 }), { point: { x: 1, y: 0.5 }, feasible: true });
  });

  test("keeps an interior preference and projects an exterior one onto the disc", () => {
    for (const [preferred, expected] of [
      [{ x: 0.25, y: 0.5 }, { x: 0.25, y: 0.5 }],
      // (3, 4) has length 5, so the unit disc holds it at (0.6, 0.8).
      [{ x: 3, y: 4 }, { x: 0.6, y: 0.8 }],
    ] as const) {
      const result = solveHalfPlaneProgram([], 1, preferred);
      assert.ok(result.feasible);
      assert.ok(Math.abs(result.point.x - expected.x) <= 1e-12 && Math.abs(result.point.y - expected.y) <= 1e-12);
    }
  });

  test("relaxes infeasible half-planes and says so", () => {
    const found = solveHalfPlaneProgram(
      [{ point: { x: -1, y: 0 }, direction: { x: 0, y: 1 } }, { point: { x: 1, y: 0 }, direction: { x: 0, y: -1 } }],
      5,
      { x: 0, y: 0 },
    );
    assert.equal(found.feasible, false);
    assert.ok(Math.abs(found.point.x) <= 1e-12);
  });

  test("refuses a nonpositive radius, a hard count out of range and a non-unit direction", () => {
    assert.throws(() => solveHalfPlaneProgram([up], 0, { x: 0, y: 0 }));
    assert.throws(() => solveHalfPlaneProgram([up], 1, { x: 0, y: 0 }, 2));
    assert.throws(() => solveHalfPlaneProgram([{ point: { x: 0, y: 0 }, direction: { x: 0, y: 1.001 } }], 1, { x: 0, y: 0 }));
  });

  test("admits a direction within 1e-6 of unit length", () => {
    const nearly: IAutoMovieSolveHalfPlaneProgram.ILine = { point: { x: 1, y: 0 }, direction: { x: 0, y: 1 + 5e-7 } };
    assert.equal(solveHalfPlaneProgram([nearly], 5, { x: 0, y: 0 }).feasible, true);
  });
});
