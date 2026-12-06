import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { combine } from "./combine";

describe("combine", () => {
  test("sums weighted vectors", () => {
    assert.deepStrictEqual(
      combine([
        [2, [1, 0, 0]],
        [-1, [0, 3, 0]],
        [0.5, [0, 0, 4]],
      ]),
      [2, -3, 2],
    );
  });

  test("is the zero vector for no terms", () => {
    assert.deepStrictEqual(combine([]), [0, 0, 0]);
  });
});
