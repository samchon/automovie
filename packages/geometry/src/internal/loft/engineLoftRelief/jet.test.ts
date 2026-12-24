import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { jet } from "./jet";
import type { IAutoMovieLoftRelief } from "../../../geometry/loft/IAutoMovieLoftRelief";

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

describe("jet", () => {
  test("reads the unshifted height jet half a knot from the centre", () => {
    const b: number = 23 / 48;
    const expected: number[] = [9 * b * b, (9 * b) / 8, (45 * b) / 2, (-9 * b) / 50, 45 / 16, -72 * b];
    close(jet(relief, 17.5, 0.375), expected);
    close(jet({ ...relief, shift: new Array<number>(49).fill(0) }, 17.5, 0.375), expected);
  });

  test("adds the station shift before reading the height", () => {
    // The nine central shift controls of 2 mm sum to a 2 mm shift at the
    // centre; there the central basis is 2/3 - (2/5)^2 + (2/5)^3 / 2.
    const shift: number[] = Array.from({ length: 49 }, (_: unknown, index: number): number => {
      const row: number = Math.floor(index / 7);
      const column: number = index % 7;
      return row >= 2 && row <= 4 && column >= 2 && column <= 4 ? 2 : 0;
    });
    const expected: number = 6 * (2 / 3 - (2 / 5) ** 2 + (2 / 5) ** 3 / 2);
    assert.ok(Math.abs(jet({ ...relief, shift }, 20, 0.5)[0]! - expected) <= 1e-11);
  });

  test("applies the chain rule of a linear shift's station slope", () => {
    // Rows of 5 (r - 1) mm reproduce the shift D(s) = s - 10, so station 15
    // reads the centre knot at 20 with the station rate doubled: f_ss gains a².
    const shift: number[] = Array.from({ length: 49 }, (_: unknown, index: number): number =>
      (Math.floor(index / 7) - 1) * 5,
    );
    close(jet({ ...relief, shift }, 15, 0.5), [
      4,
      0,
      0,
      (9 * (-2) * (2 / 3) / 25) * 4,
      0,
      9 * (2 / 3) * (-2) * 16,
    ]);
  });
});
