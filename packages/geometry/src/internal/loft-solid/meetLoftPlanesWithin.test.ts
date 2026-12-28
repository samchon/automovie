import assert from "node:assert/strict";
import { test } from "vitest";

import { meetLoftPlanesWithin } from "./meetLoftPlanesWithin";
import { solveLoftPlanes } from "./solveLoftPlanes";
import { sumLoftPlanes } from "./sumLoftPlanes";

/** Spring so weak that it moves no step by more than the tolerance below. */
const WEAK: number = 1e-12;
const near = (actual: readonly number[], expected: readonly number[]): void =>
  expected.forEach((value, a) => assert.ok(Math.abs(actual[a]! - value) < 1e-9, `${actual} for ${expected}`));

/** Planes that count how often they are gone through. */
function counted(planes: readonly number[][]): { readonly planes: Iterable<readonly number[]>; readonly walks: () => number } {
  let walks: number = 0;
  return { planes: { [Symbol.iterator]: () => { ++walks; return planes[Symbol.iterator](); } }, walks: () => walks };
}

/** Two planes through the line x = 3, y = 0, and a third one at z = 9. */
const PLANES: readonly number[][] = [[3, 0, 0, 1, 0, 0], [3, 0, 0, 0.6, 0.8, 0], [0, 0, 9, 0, 0, 1]];

test("planes are gone through once, however many bounds hold the step", () => {
  for (const [bound, expected] of [
    // No bound is reached, then those of z, of z and x, and of all three.
    [[10, 10, 10], [3, 0, 9]],
    [[10, 10, 4], [3, 0, 4]],
    // With x held at one, the second plane alone leads y to where 0.6 (1 - 3) + 0.8 y is zero.
    [[1, 2, 4], [1, 1.5, 4]],
    [[1, 1, 4], [1, 1, 4]],
  ] as const) {
    const { planes, walks } = counted(PLANES);
    near(meetLoftPlanesWithin(planes, [0, 0, 0], WEAK, bound.map((v) => -v), bound), expected);
    assert.equal(walks(), 1);
  }
});

test("control: sums that are gathered again for each held axis go through the planes once for each solve", () => {
  const { planes, walks } = counted(PLANES);
  const steps = [[null, null, null], [null, null, 4], [1, null, 4]].map((held) =>
    solveLoftPlanes(sumLoftPlanes(planes, [0, 0, 0], WEAK), held));
  near(steps[2]!, [1, 1.5, 4]);
  assert.equal(walks(), 3);
});

test("a spring holds the directions that no plane decides", () => {
  near(solveLoftPlanes(sumLoftPlanes([[2, 5, 7, 1, 0, 0]], [1, 1, 1], WEAK)), [1, 0, 0]);
  // As heavy as the plane, it leaves half of the way.
  near(solveLoftPlanes(sumLoftPlanes([[2, 5, 7, 1, 0, 0]], [1, 1, 1], 1)), [0.5, 0, 0]);
});
