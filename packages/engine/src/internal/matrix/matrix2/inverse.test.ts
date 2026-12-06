import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { inverse } from "./inverse";

describe("inverse", () => {
  test("divides the adjugate by the determinant", () => {
    // det [[4, 7], [2, 6]] = 10.
    assert.deepStrictEqual(
      inverse([
        [4, 7],
        [2, 6],
      ]),
      [
        [0.6, -0.7],
        [-0.2, 0.4],
      ],
    );
  });

  test("returns the matrix's own inverse for an involution", () => {
    const swap: [[number, number], [number, number]] = [
      [0, 1],
      [1, 0],
    ];
    assert.deepStrictEqual(inverse(swap), [
      [-0, 1],
      [1, -0],
    ]);
  });
});
