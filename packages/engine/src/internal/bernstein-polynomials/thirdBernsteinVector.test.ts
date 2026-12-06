import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieBernsteinPolynomial64 } from "@automovie/interface";

import { thirdBernsteinVector } from "./thirdBernsteinVector";

describe("thirdBernsteinVector", () => {
  test("cuts the line x = 3t into its unit thirds", () => {
    const thirds: AutoMovieBernsteinPolynomial64[] = thirdBernsteinVector([
      [0, 0, 0],
      [3, 0, 0],
    ]);
    const expected: number[][] = [[0, 1], [1, 2], [2, 3]];
    assert.equal(thirds.length, 3);
    thirds.forEach((piece: AutoMovieBernsteinPolynomial64, i: number): void =>
      piece.forEach(([x, y, z], j: number): void => {
        assert.ok(Math.abs(x - expected[i]![j]!) <= 4 * Number.EPSILON);
        assert.deepEqual([y, z], [0, 0]);
      }),
    );
  });
});
