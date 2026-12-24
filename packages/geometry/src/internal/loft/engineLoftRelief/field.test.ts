import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { field } from "./field";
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

describe("field", () => {
  test("reads the tensor-product jet at the centre knot", () => {
    // Knot weights 2/3 and second-derivative weight -2; su = 1/5, sv = 4.
    close(field(relief, relief.heights, 20, 0.5), [
      4,
      0,
      0,
      9 * (-2) * (2 / 3) / 25,
      0,
      9 * (2 / 3) * (-2) * 16,
    ]);
  });

  test("reads every partial half a knot from the centre", () => {
    // B = 23/48, B' = 5/8 and B'' = -1/2 there.
    const b: number = 23 / 48;
    close(field(relief, relief.heights, 17.5, 0.375), [
      9 * b * b,
      (9 * b) / 8,
      (45 * b) / 2,
      (-9 * b) / 50,
      45 / 16,
      -72 * b,
    ]);
  });

  test("returns zeros outside the station window and phase window", () => {
    assert.deepEqual(field(relief, relief.heights, 10, 0.5), [0, 0, 0, 0, 0, 0]);
    assert.deepEqual(field(relief, relief.heights, 20, 1.5), [0, 0, 0, 0, 0, 0]);
  });

  test("reads a constant net as a constant with vanishing partials", () => {
    close(field(relief, new Array<number>(49).fill(0.25), 21, 0.3), [0.25, 0, 0, 0, 0, 0]);
  });
});
