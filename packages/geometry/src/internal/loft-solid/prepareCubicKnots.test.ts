import assert from "node:assert/strict";
import { test } from "vitest";

import type { ICubicKnots } from "./ICubicKnots";
import { prepareCubicKnots } from "./prepareCubicKnots";

/** The bend at every knot, and the value and slope at each place, of the cubic through these values. */
function draw(
  { bend, weigh }: ICubicKnots, values: readonly number[], places: readonly (readonly [number, number])[],
): number[][] {
  const { value, slope } = weigh(places);
  return [bend, value, slope].map((rows) =>
    rows.map((row) => row.reduce((sum, weight, k) => sum + weight * values[k]!, 0)));
}

function near(drawn: readonly number[][], asked: readonly number[][]): void {
  asked.forEach((row, i) => {
    assert.equal(drawn[i]!.length, row.length);
    row.forEach((wanted, k) => assert.ok(Math.abs(drawn[i]![k]! - wanted) < 1e-12, `${JSON.stringify(drawn)} instead of ${JSON.stringify(asked)}`));
  });
}

test("a cubic with open ends runs through its values and has no bend there", () => {
  // From 0 to 1 it is 1.5 x - x^3 / 2, and its reflection from 1 to 2.
  near(
    draw(prepareCubicKnots([0, 1, 2]), [0, 1, 0], [[0, 0], [0, 0.5], [1, 0], [1, 0.5]]),
    [[0, -3, 0], [0, 0.6875, 1, 0.6875], [1.5, 1.125, 0, -1.125]],
  );
});

test("a corner ends the curves on both of its sides", () => {
  near(
    draw(prepareCubicKnots([0, 1, 2], undefined, [1]), [0, 1, 0], [[0, 0.25], [0, 1], [1, 0], [1, 0.75]]),
    [[0, 0, 0], [0.25, 1, 1, 0.25], [1, 1, -1, -1]],
  );
});

test("a period closes the curve", () => {
  // At the top and the foot 4 m = -12 while the bend at the crossings is zero.
  near(
    draw(prepareCubicKnots([0, 1, 2, 3], 4), [1, 0, -1, 0], [[0, 0.5], [3, 0.5], [0, 0]]),
    [[-3, 0, 3, 0], [0.6875, 0.6875, 1], [-1.125, 1.125, 0]],
  );
});
