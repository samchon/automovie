import assert from "node:assert/strict";
import { test } from "vitest";

import { distinctSeconds } from "./distinctSeconds";
import { isOneSecond } from "./isOneSecond";

test("seconds that name one instant leave the one that is given first, in the order of time", (): void => {
  // 0.1 * 3.5 rounds to one step below 0.35.
  const below: number = 0.35 - Number.EPSILON / 4;
  assert.ok(below < 0.35);
  assert.deepEqual(distinctSeconds([1, 0.35, below, 0]), [0, 0.35, 1]);
  assert.deepEqual(distinctSeconds([1, below, 0.35, 0]), [0, below, 1]);
  assert.deepEqual(distinctSeconds([0.35, 0.35]), [0.35]);
  assert.deepEqual(distinctSeconds([]), []);
  // A tenth of a microsecond apart are two instants, and so are both sides of a short flight.
  assert.deepEqual(distinctSeconds([0.35, 0.35 + 1e-7, 0.35 - 1e-7]), [0.35 - 1e-7, 0.35, 0.35 + 1e-7]);
});

test("caller time tolerance collapses seconds within it while keeping the first stated second", (): void => {
  assert.equal((isOneSecond as (a: number, b: number, tol?: number) => boolean)(0.35, 0.35 + 5e-5, 1e-4), true);
  assert.equal((isOneSecond as (a: number, b: number, tol?: number) => boolean)(0.35, 0.35 + 2e-4, 1e-4), false);
  assert.deepEqual(
    (distinctSeconds as (seconds: Iterable<number>, tol?: number) => number[])(
      [0.35, 0.35 + 5e-5, 0.35 + 2e-4],
      1e-4,
    ),
    [0.35, 0.35 + 2e-4],
  );
});
