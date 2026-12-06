import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieSolveHalfPlaneProgram } from "@automovie/interface";

import { relaxHalfPlanes } from "./relaxHalfPlanes";

describe("relaxHalfPlanes", () => {
  // x <= -1 and x >= 1: every point violates one by at least 1, least at x = 0.
  const lines: IAutoMovieSolveHalfPlaneProgram.ILine[] = [
    { point: { x: -1, y: 0 }, direction: { x: 0, y: 1 } },
    { point: { x: 1, y: 0 }, direction: { x: 0, y: -1 } },
  ];

  test("moves to the point of least greatest violation", () => {
    const point = relaxHalfPlanes(lines, 1, 5, { x: -1, y: 0 }, 0);
    assert.ok(Math.abs(point.x) <= 1e-12, `${point.x}`);
  });

  test("keeps a hard half-plane exact while relaxing the rest", () => {
    const point = relaxHalfPlanes(lines, 1, 5, { x: -1, y: 0 }, 1);
    assert.ok(point.x <= -1 + 1e-12, `${point.x}`);
  });
});
