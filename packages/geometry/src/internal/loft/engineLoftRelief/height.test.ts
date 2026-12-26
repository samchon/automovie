import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { height } from "./height";
import type { IAutoMovieLoftRelief } from "../../../geometry/loft/IAutoMovieLoftRelief";

/** One 9 mm control at the centre of a 7 × 7 net over 20 mm and one radian. */
const relief: IAutoMovieLoftRelief = {
  name: "bump",
  stations: { start: 10, end: 30 },
  phases: { start: 0, end: 1 },
  axis: [1, 0, 0],
  rows: 7,
  columns: 7,
  heights: Array.from({ length: 49 }, (_: unknown, index: number): number =>
    index === 24 ? 9 : 0,
  ),
};

function close(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value: number, index: number): void =>
    assert.ok(Math.abs(value - expected[index]!) <= 1e-11, `${index}: ${value}`),
  );
}

describe("height", () => {
  test("reads the bump's peak with zero slopes at its centre knot", () => {
    // The centre control weighs 2/3 along each direction.
    close(height(relief, 20, 0.5), [4, 0, 0]);
  });

  test("reads the height and its partials half a knot from the centre", () => {
    // B = 23/48 and B' = 5/8 there; knots advance 1/5 per mm and 4 per radian.
    const b: number = 23 / 48;
    close(height(relief, 17.5, 0.375), [9 * b * b, (9 * b) / 8, (45 * b) / 2]);
  });

  test("vanishes on and outside the window's edges", () => {
    for (const [s, t] of [[5, 0.5], [10, 0.5], [30, 0.5], [20, 1], [20, 2]] as const)
      assert.deepEqual(height(relief, s, t), [0, 0, 0]);
  });

  test("reads the height at the station that a declared shift leads to", () => {
    // An even shift of 2.5 mm leads from 17.5 mm to the bump's peak, where B = 2/3 and B' = 0 along the stations.
    const shifted: IAutoMovieLoftRelief = { ...relief, shift: new Array<number>(49).fill(2.5) };
    close(height(shifted, 17.5, 0.375), [9 * (2 / 3) * (23 / 48), 0, 9 * (2 / 3) * (5 / 8) * 4]);
  });
});
