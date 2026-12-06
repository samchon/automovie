import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieSolveHalfPlaneProgram } from "@automovie/interface";

import { solveHalfPlaneLine } from "./solveHalfPlaneLine";

describe("solveHalfPlaneLine", () => {
  // The vertical line x = 1, pointing up; the disc of radius 2 cuts it at y = ±√3.
  const line: IAutoMovieSolveHalfPlaneProgram.ILine = { point: { x: 1, y: 0 }, direction: { x: 0, y: 1 } };

  test("projects the preferred point onto the line, clamped to the disc", () => {
    assert.deepEqual(solveHalfPlaneLine([line], 0, 2, { x: 5, y: 0.5 }, false), { x: 1, y: 0.5 });
    const clamped = solveHalfPlaneLine([line], 0, 2, { x: 5, y: 5 }, false)!;
    assert.ok(Math.abs(clamped.x - 1) <= 1e-15 && Math.abs(clamped.y - Math.sqrt(3)) <= 1e-15);
  });

  test("goes to the disc's end along the preferred direction when directional", () => {
    const end = solveHalfPlaneLine([line], 0, 2, { x: 0, y: -1 }, true)!;
    assert.ok(Math.abs(end.x - 1) <= 1e-15 && Math.abs(end.y + Math.sqrt(3)) <= 1e-15);
  });

  test("clips the line by earlier half-planes and refuses an empty interval", () => {
    // The earlier half-plane y <= 0.25: its line through (0, 0.25), pointing -x, inside on its left.
    const cap: IAutoMovieSolveHalfPlaneProgram.ILine = { point: { x: 0, y: 0.25 }, direction: { x: -1, y: 0 } };
    assert.deepEqual(solveHalfPlaneLine([cap, line], 1, 2, { x: 1, y: 1 }, false), { x: 1, y: 0.25 });
    assert.equal(solveHalfPlaneLine([{ point: { x: 3, y: 0 }, direction: { x: 0, y: 1 } }], 0, 2, { x: 0, y: 0 }, false), null);
  });
});
