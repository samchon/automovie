import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { descendByCompass } from "./descendByCompass";

const WIDE = [-180, 180] as const;

/** Zero inside a ball of three degrees round a point, else the square of the way to it. */
function around(...point: readonly number[]): (angles: readonly number[]) => number {
  return (angles) => {
    const way: number = Math.hypot(...angles.map((angle, index) => angle - point[index]!));
    return way <= 3 ? 0 : (way - 3) ** 2;
  };
}

describe("descendByCompass", () => {
  it("keeps angles that are admitted from the first and reads them once", () => {
    let reads = 0;
    const found = descendByCompass([5, 5], [WIDE, WIDE], () => { ++reads; return 0; });
    assert.deepEqual(found, { angles: [5, 5], cost: 0 });
    assert.equal(reads, 1);
  });

  it("finds an admitted place off every axis of the start", () => {
    let reads = 0;
    const cost = around(61, -37, 112);
    const found = descendByCompass([0, 0, 0], [WIDE, WIDE, WIDE], (angles) => { ++reads; return cost(angles); });
    assert.equal(found.cost, 0);
    assert.equal(cost(found.angles), 0);
    // Six reads of a pass, each step length for a few passes.
    assert.ok(reads < 200);
  });

  it("stays between the ends of each angle and leaves a closed one alone", () => {
    const found = descendByCompass([0, 10], [[-20, 20], [10, 10]], around(90, 10));
    assert.deepEqual(found.angles, [20, 10]);
    assert.ok(found.cost > 0);
  });
});
