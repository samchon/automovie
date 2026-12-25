import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { near } from "../test/trial/near";
import type { ICoveredWay } from "./ICoveredWay";
import { secondCovered } from "./secondCovered";

/** From rest to 2 m/s in a second, a second at this speed, and then a halt. */
const COVERED: ICoveredWay = [
  { start: 1, end: 2, metres: 0, speeds: [0, 2] },
  { start: 2, end: 3, metres: 1, speeds: [2, 2] },
  { start: 3, end: 4, metres: 3, speeds: [0, 0] },
];

describe("The second at which a way is covered", (): void => {
  test("counts from the second that is asked, at every speed", (): void => {
    for (const [from, metres, second] of [
      [0, 0.25, 1.5], [1, 1, 2], [1, 2, 2.5], [1.5, 1.75, 2.5], [2.5, 1, 3],
    ] as const)
      near(secondCovered(COVERED, from, metres, 0.001)!, second, 1e-12, `${metres} m since ${from} s`);
  });

  test("is none where the way ends before, but for what may lack", (): void => {
    assert.equal(secondCovered(COVERED, 1, 3.1, 0.001), null);
    assert.equal(secondCovered(COVERED, 1, 3.0005, 0.001), 3);
    assert.equal(secondCovered([], 0, 1, 0.001), null);
  });
});
