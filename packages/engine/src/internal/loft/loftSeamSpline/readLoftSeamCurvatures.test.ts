import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readLoftSeamCurvatures } from "./readLoftSeamCurvatures";

describe("readLoftSeamCurvatures", () => {
  test("holds the natural end conditions and zero curvature on a line", () => {
    const t: number[] = [0, 1, 3, 4];
    const values: number[][] = t.map((x: number): number[] => [2 * x - 1]);
    assert.deepEqual(readLoftSeamCurvatures(t, values), [[0], [0], [0], [0]]);
  });

  test("returns zeros of the value width below three knots", () => {
    assert.deepEqual(
      readLoftSeamCurvatures(
        [0, 1],
        [
          [1, 2],
          [3, 5],
        ],
      ),
      [
        [0, 0],
        [0, 0],
      ],
    );
  });

  test("solves one interior row by hand on uneven knots", () => {
    // h = (1, 2): 2 (1 + 2) M1 = 6 ((9 - 1) / 2 - (1 - 0) / 1) gives M1 = 3.
    assert.deepEqual(readLoftSeamCurvatures([0, 1, 3], [[0], [1], [9]]), [
      [0],
      [3],
      [0],
    ]);
  });

  test("solves the tridiagonal system of two interior knots per column", () => {
    // 4 M1 + M2 = 6 and M1 + 4 M2 = -12 give M1 = 2.4 and M2 = -3.6; the second
    // column is the first negated.
    const out: number[][] = readLoftSeamCurvatures(
      [0, 1, 2, 3],
      [
        [0, 0],
        [0, 0],
        [1, -1],
        [0, 0],
      ],
    );
    const expected: number[] = [0, 2.4, -3.6, 0];
    out.forEach((row: number[], i: number): void => {
      assert.ok(Math.abs(row[0]! - expected[i]!) < 1e-12);
      assert.ok(Math.abs(row[1]! + expected[i]!) < 1e-12);
    });
  });
});
