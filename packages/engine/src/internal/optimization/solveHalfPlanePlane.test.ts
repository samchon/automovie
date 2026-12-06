import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieSolveHalfPlaneProgram } from "@automovie/interface";

import { solveHalfPlanePlane } from "./solveHalfPlanePlane";

describe("solveHalfPlanePlane", () => {
  test("keeps a preferred point inside the disc and every half-plane", () => {
    const lines: IAutoMovieSolveHalfPlaneProgram.ILine[] = [{ point: { x: 1, y: 0 }, direction: { x: 0, y: 1 } }];
    assert.deepEqual(solveHalfPlanePlane(lines, 3, { x: 0.5, y: 0.5 }, false), { failed: 1, point: { x: 0.5, y: 0.5 } });
  });

  test("scales an outside preferred point onto the disc", () => {
    assert.deepEqual(solveHalfPlanePlane([], 2, { x: 3, y: 4 }, false), { failed: 0, point: { x: 1.2, y: 1.6 } });
  });

  test("reports the first half-plane it cannot meet", () => {
    // x <= -1 and then x >= 1 cannot both hold.
    const lines: IAutoMovieSolveHalfPlaneProgram.ILine[] = [
      { point: { x: -1, y: 0 }, direction: { x: 0, y: 1 } },
      { point: { x: 1, y: 0 }, direction: { x: 0, y: -1 } },
    ];
    assert.equal(solveHalfPlanePlane(lines, 5, { x: 0, y: 0 }, false).failed, 1);
  });
});
