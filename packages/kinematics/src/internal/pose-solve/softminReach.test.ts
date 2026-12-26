import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { softminReach } from "./softminReach";

describe("A distance softly kept below the reach of a chain", (): void => {
  const reach: number = 1;

  test("an inner distance stays, and a far one comes close to the reach from below", (): void => {
    assert.ok(Math.abs(softminReach(0.3, reach) - 0.3) < 1e-5);
    // At the reach itself the border takes `0.05 * ln 2` away.
    assert.ok(Math.abs(softminReach(reach, reach) - (1 - 0.05 * Math.LN2)) < 1e-12);
    const far: number = softminReach(100, reach);
    assert.ok(far <= reach && far > reach - 1e-6, `${far}`);
  });

  test("a greater distance never gives a smaller one, and none passes itself or the reach", (): void => {
    let before: number = softminReach(0, reach);
    assert.equal(before, 0);
    for (const distance of [1e-12, 0.1, 0.5, 0.8, 0.95, 1, 1.05, 1.5, 5]) {
      const kept: number = softminReach(distance, reach);
      assert.ok(kept >= before && kept <= Math.min(distance, reach), `${distance} gives ${kept} after ${before}`);
      before = kept;
    }
  });

  test("a chain with an open slide keeps every distance", (): void => {
    assert.equal(softminReach(2.5, Infinity), 2.5);
  });
});
