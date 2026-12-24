import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { leastSlip } from "./leastSlip";

describe("The rates with the least slip", (): void => {
  /** The most that a speed at a touch may be off: a millimetre in each second. */
  const SPEED: number = 0.001;
  const near = (found: readonly number[], wanted: readonly number[]): void => {
    assert.equal(found.length, wanted.length);
    found.forEach((value, index) => assert.ok(Math.abs(value - wanted[index]!) <= SPEED, `${found} in place of ${wanted}`));
  };

  test("they take away what they can, and leave what stands square to them", (): void => {
    near(leastSlip([{ speeds: [2, 0], size: 2 }], [3, 5]), [-1.5]);
    // Two that act on one touch together, solved by hand.
    near(leastSlip([{ speeds: [1, 1], size: 1 }, { speeds: [0, 2], size: 2 }], [1, 4]), [-1, -1.5]);
  });

  test("they are the mean by squares where one freedom serves two touches", (): void => {
    // The least of (3 + 2 q)² + (4 + q)² lies at q = −(3 · 2 + 4) / 5.
    near(leastSlip([{ speeds: [2, 1], size: 2 }], [3, 4]), [-2]);
  });

  test("of two that do the same the first one moves, and one that does nothing stays", (): void => {
    near(leastSlip([{ speeds: [0, 0], size: 1 }, { speeds: [1, 2], size: 2 }, { speeds: [2, 4], size: 4 }], [1, 2]), [0, -1, 0]);
    near(leastSlip([{ speeds: [1e-12, 0], size: 1 }], [1, 0]), [0]);
    near(leastSlip([], [1]), []);
  });
});
