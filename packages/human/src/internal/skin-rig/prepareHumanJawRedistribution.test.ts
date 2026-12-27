import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanJawRedistribution } from "./prepareHumanJawRedistribution";

/** Compare each entry in the original physical units. */
function near(
  actual: readonly number[],
  expected: readonly number[],
  tolerance: number,
): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value: number, i: number): void => {
    assert.ok(Math.abs(value - expected[i]!) <= tolerance,
      `component ${i} differs by ${value - expected[i]!}, tolerance ${tolerance}`);
  });
}

test("keeps the dominant joint first when merging a split influence", (): void => {
  const bones: number[] = [2, 0, 0, 1];
  const weights: number[] = [0.375, 0.25, 0.25, 0.125];
  const bind: (vertex: number, share: number) => number =
    prepareHumanJawRedistribution(0, 1, bones, weights);
  near([bind(0, 0.125)], [0.125], Number.EPSILON);
  assert.deepEqual(bones, [0, 2, 1, 0]);
  near(weights, [0.5, 0.375, 0.125, 0], Number.EPSILON);
});

test("includes the primary joint's normalization remainder", (): void => {
  const bones: number[] = [1, 0, 1, 1];
  const weights: number[] = [0.75, 0.25 - Number.EPSILON, 0, Number.EPSILON];
  const bind: (vertex: number, share: number) => number =
    prepareHumanJawRedistribution(0, 1, bones, weights);
  near([bind(0, 0.5)], [0.5], Number.EPSILON / 2);
  near(weights, [0.5, 0.5, 0, 0], Number.EPSILON / 2);
});

test("keeps other bones, and the lightest of a full row gives its slot to the head", (): void => {
  const bones: number[] = [0, 2, 0, 0, 1, 2, 3, 4, 0, 1, 2, 3];
  const weights: number[] = [0.75, 0.25, 0, 0, 0.5, 0.25, 0.125, 0.125, 0.5, 0.25, 0.125, 0.125];
  const bind: (vertex: number, share: number) => number =
    prepareHumanJawRedistribution(0, 1, bones, weights);
  near([bind(0, 0.5), bind(1, 0.25), bind(2, 1)], [0.5, 0.25, 0.75], Number.EPSILON);
  assert.deepEqual(bones, [1, 2, 0, 0, 0, 2, 1, 3, 1, 2, 3, 0]);
  near(weights, [0.5, 0.25, 0.25, 0, 0.375, 0.25, 0.25, 0.125, 0.75, 0.125, 0.125, 0], Number.EPSILON);
});
