import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IPrepareWalkStationStretch } from "./IPrepareWalkStationStretch";
import { prepareWalkStationSecondAt } from "./prepareWalkStationSecondAt";

// 1 m over [0, 2] s, a stand over [2, 2.5] s, then 2 m over [2.5, 4.5] s.
const WAY: readonly IPrepareWalkStationStretch[] = [
  { start: 0, end: 2, from: 0, to: 1, rate: 0.5 },
  { start: 2, end: 2.5, from: 1, to: 1, rate: 0 },
  { start: 2.5, end: 4.5, from: 1, to: 3, rate: 1 },
];

test("reads the second a length is reached along its stretch", () => {
  const secondAt: (length: number) => number = prepareWalkStationSecondAt(WAY);
  assert.equal(secondAt(0), 0);
  assert.equal(secondAt(0.5), 1);
  assert.equal(secondAt(2), 3.5);
});

test("reaches a length a stand shares at its first arrival and holds the end past the way", () => {
  const secondAt: (length: number) => number = prepareWalkStationSecondAt(WAY);
  assert.equal(secondAt(1), 2);
  assert.equal(secondAt(5), 4.5);
});
