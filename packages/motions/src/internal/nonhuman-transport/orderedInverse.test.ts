import { assert, test } from "../../../../../test/src/support/unit";

import { prepareMonotoneInverse } from "./prepareMonotoneInverse";
import { readOrderedMonotoneInverses } from "./readOrderedMonotoneInverses";

test("matches the independent first arrival at both sides of a stationary interval", () => {
  // Travel is 2 m/s to 2 s, holds until 4 s, then resumes at 2 m/s to 6 s.
  const distance = (second: number): number =>
    2 * Math.min(second, 2) + 2 * Math.max(0, second - 4);
  const range = { start: 1, end: 6, atStart: 2, atEnd: 8 };
  const targets = [-1, 2, 2, 3, 4, 4, 4.5, 5, 6, 7.5, 8, 9];
  const expected = [1, 1, 1, 1.5, 2, 2, 4.25, 4.5, 5, 5.75, 6, Infinity];
  const ordered = readOrderedMonotoneInverses(distance, range, targets);

  assert.deepEqual(ordered, expected);
  assert.deepEqual(ordered, targets.map(prepareMonotoneInverse(distance, 1, 6)));
});

test("returns the beginning of a terminal plateau for the final value", () => {
  assert.deepEqual(
    readOrderedMonotoneInverses(
      (second: number): number => Math.min(second, 1),
      { start: 0, end: 2, atStart: 0, atEnd: 1 },
      [0.5, 1, 1, 1.25],
    ),
    [0.5, 1, 1, Infinity],
  );
});

test("finds the first representable second when no second reaches the target exactly", () => {
  const unit: number = Number.MIN_VALUE;
  // The two smallest positive seconds produce 2 and 4 units, so 3 units
  // first become reachable at the second positive binary64 value.
  assert.deepEqual(
    readOrderedMonotoneInverses(
      (second: number): number => 2 * second,
      { start: 0, end: 1, atStart: 0, atEnd: 2 },
      [2 * unit, 3 * unit, 4 * unit],
    ),
    [unit, 2 * unit, 2 * unit],
  );
});
