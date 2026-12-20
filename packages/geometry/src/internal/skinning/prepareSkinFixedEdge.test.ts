import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareSkinFixedEdge } from "./prepareSkinFixedEdge";

test("projects one free column onto the exact section of the stretch ball", (): void => {
  const residual: Float64Array = new Float64Array(3);
  const root: number = Math.sqrt(3);
  for (const [edge, point, expected] of [
    [0, [3, 4, 0], [1.2, 1.6, 0]],
    [1, [3 * root, 6.4, 0], [0.6 * root, 1.6, 0]],
    [2, [1, 3, 4], [0, 1.2, 1.6]],
    [3, [1, 3, 4], [0, 1.2, 1.6]],
  ] as const) {
    const project: ReturnType<typeof prepareSkinFixedEdge> =
      prepareSkinFixedEdge(2, edge, 0, 0);
    const squared: number = project(residual, point[0], point[1], point[2]);
    let distance: number = 0;
    for (let i: number = 0; i < 3; ++i) {
      const error: number = point[i]! - expected[i]!;
      distance += error * error;
      assert.ok(Math.abs(residual[i]! - error) < 1e-12);
    }
    assert.ok(Math.abs(squared - distance) < 1e-12);
    assert.equal(project(residual, 0, 1, 0), 0);
  }
});
