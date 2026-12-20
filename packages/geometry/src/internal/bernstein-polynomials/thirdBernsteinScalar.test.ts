import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { thirdBernsteinScalar } from "./thirdBernsteinScalar";

describe("thirdBernsteinScalar", () => {
  test("keeps a constant on every third", () => {
    assert.deepEqual(thirdBernsteinScalar([5, 5]), [[5, 5], [5, 5], [5, 5]]);
  });

  test("cuts t^2 into (t/3)^2, ((1 + t)/3)^2 and ((2 + t)/3)^2", () => {
    // ((k + t)/3)^2 has Bernstein controls [k^2, k(k + 1), (k + 1)^2] / 9.
    const expected: number[][] = [
      [0, 0, 1 / 9],
      [1 / 9, 2 / 9, 4 / 9],
      [4 / 9, 6 / 9, 1],
    ];
    thirdBernsteinScalar([0, 0, 1]).forEach((piece: number[], i: number) =>
      piece.forEach((v: number, j: number): void =>
        assert.ok(Math.abs(v - expected[i]![j]!) <= 4 * Number.EPSILON),
      ),
    );
  });
});
