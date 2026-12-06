import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { largestDenseEntry } from "./largestDenseEntry";

describe("largestDenseEntry", () => {
  test("returns the greatest magnitude, sign ignored", () => {
    assert.equal(largestDenseEntry([[1, -7], [3, 2]]), 7);
  });

  test("returns zero for empty or all-zero rows", () => {
    assert.equal(largestDenseEntry([]), 0);
    assert.equal(largestDenseEntry([[0, -0]]), 0);
  });
});
