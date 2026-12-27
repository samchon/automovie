import assert from "node:assert/strict";
import { test } from "vitest";

import { findWidestLoftStep } from "./findWidestLoftStep";

/** The step of a vertex at a place of the plane z = 5 within a rim that turns to the left as seen from above. */
function step(at: readonly [number, number], rim: readonly (readonly [number, number])[], normal = [0, 0, 1]): number[] {
  const found = findWidestLoftStep({
    positions: [at, ...rim].flatMap(([x, y]) => [x, y, 5]),
    normals: [at, ...rim].flatMap(() => normal),
    vertex: 0,
    sides: rim.map((_, i) => [i + 1, (i + 1) % rim.length + 1]),
  });
  assert.ok(found);
  return found;
}

const near = (value: readonly number[], expected: readonly number[]): void =>
  value.forEach((v, a) => assert.ok(Math.abs(v - expected[a]!) < 1e-6, `${value.join(", ")} instead of ${expected.join(", ")}`));

test("a vertex beyond a triangle goes to the middle of its inscribed circle", () => {
  // The sides 3, 4 and 5 leave a circle of the radius (3 + 4 - 5) / 2 = 1.
  near(step([7, 7], [[0, 0], [4, 0], [0, 3]]), [-6, -6, 0]);
});

test("a thin triangle improves along a long edge even where clearance is already maximal", () => {
  // All centres between x = -2 and 2 have the same least height of 1.
  // Only x = 0 minimises the sum of the two squared sides to each long
  // edge. Raising or lowering the vertex shortens one of the heights.
  const found = findWidestLoftStep({
    positions: [2, 0, 0, -3, -1, 0, 3, -1, 0, 3, 1, 0, -3, 1, 0],
    normals: Array.from({ length: 5 }, () => [0, 0, 1]).flat(),
    vertex: 0,
    sides: [[1, 2], [2, 3], [3, 4], [4, 1]],
    // Base 6, height 1, squared sides 36, 26 and 2.
    form: 12 * Math.sqrt(3) / 64,
  });
  assert.ok(found);
  near(found, [-2, 0, 0]);
});

test("a rim that bends inward keeps the vertex beyond the bend, where the mean of the rim does not lie", () => {
  // A square of the side 6 with a notch from its top down to (0, 3). Inside both sides of
  // the notch y <= 3 + x and y <= 3 - x hold. The circle touches them and the floor, so
  // (3 - r) / sqrt(2) = r. The mean of the rim is (0, 3), which is the notch itself.
  near(step([0, 3], [[-3, 0], [3, 0], [3, 6], [0, 3], [-3, 6]]), [0, 3 / (1 + Math.SQRT2) - 3, 0]);
});

test("the step stays in the tangent plane", () => {
  // The plane through the vertex leans by 45 degrees about the x axis, and the rim lies level.
  // Its sides at y = -2 and y = 2 are (3 + 2 s) / sqrt(2) and (1 - 2 s) / sqrt(2) away after a
  // step of s along y and z, so s is -1/2. Both other sides are farther for many steps along x.
  const lean: number = Math.SQRT1_2;
  const [, y, z] = step([1, 1], [[-2, -2], [2, -2], [2, 2], [-2, 2]], [0, -lean, lean]) as [number, number, number];
  near([y, z], [-0.5, -0.5]);
});

test("without a place inside every side the worst one is missed by the least", () => {
  // Inside of both sides x <= 0 and x >= 2 hold. Half the way misses each by 1.
  const found = findWidestLoftStep({
    positions: [5, 0, 0, 0, -9, 0, 0, 9, 0, 2, 9, 0, 2, -9, 0],
    normals: Array.from({ length: 5 }, () => [0, 0, 1]).flat(),
    vertex: 0,
    sides: [[1, 2], [3, 4]],
  });
  assert.ok(found && Math.abs(found[0] + 4) < 1e-6, JSON.stringify(found));
});
