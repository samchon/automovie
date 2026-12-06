import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { sum } from "./sum";

describe("sum", () => {
  test("adds any number of vectors", () => {
    assert.deepStrictEqual(sum([1, 0, 0], [0, 2, 0], [0, 0, 3], [-1, -1, -1]), [0, 1, 2]);
  });

  test("is the zero vector for none", () => {
    assert.deepStrictEqual(sum(), [0, 0, 0]);
  });
});
