import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareBackSubstituteDense } from "./prepareBackSubstituteDense";

describe("prepareBackSubstituteDense", () => {
  // [[2, 1, 1], [0, 3, 2], [0, 0, 4]] x = b, with the augmented column 13, 18, 12 for x = (2, 4, 3).
  const matrix: number[][] = [
    [2, 1, 1, 11],
    [0, 3, 2, 18],
    [0, 0, 4, 12],
  ];
  const substitute = prepareBackSubstituteDense(matrix);

  test("reads the augmented column when no right side is given", () => {
    assert.deepEqual(substitute(), [2, 4, 3]);
  });

  test("solves a supplied right side against the same factor", () => {
    // x = (1, 1, 1) gives b = (4, 5, 4).
    assert.deepEqual(substitute([4, 5, 4]), [1, 1, 1]);
  });
});
