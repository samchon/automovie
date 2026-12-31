import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanFoldedLimb } from "./IHumanFoldedLimb";
import { pressHumanLimb } from "./pressHumanLimb";

test("compression keeps the order of rows crossing the hinge plane without losing clearance", (): void => {
  const limb: IHumanFoldedLimb = {
    joint: [0, 0, 0],
    axis: [0, 0, 1],
    along: [Math.SQRT1_2, Math.SQRT1_2, 0],
    inward: [Math.SQRT1_2, -Math.SQRT1_2, 0],
    normal: [0, 1, 0],
    rest: [0, 1, 0],
    restAlong: [0, 1, 0],
  };
  const points: number[] = [];
  // A section spanning both sides of the plane and an unpressed end.
  for (const y of [-0.003, -0.002, -0.001, 0, 0.001, 0.002, 0.003])
    for (const z of [-0.01, 0.01]) points.push(0.04 - y, y, z);
  points.push(0.10, 0.01, 0);
  const shifts = pressHumanLimb(
    Float64Array.from(points), limb, new Float64Array(points.length / 3), Float64Array.from(points),
  );
  assert.ok(shifts);
  let previous: number = -Infinity;
  for (let i: number = 1; i < points.length; i += 6) {
    const y: number = points[i]! + shifts[i]!;
    assert.ok(y >= 0);
    assert.ok(y > previous);
    previous = y;
  }
  assert.equal(points[1]! + shifts[1]!, 0);
  assert.equal(shifts[shifts.length - 2], 0);
});
