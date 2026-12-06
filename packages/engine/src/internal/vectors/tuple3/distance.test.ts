import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { distance } from "./distance";

describe("distance", () => {
  test("is the length of the difference", () => {
    assert.strictEqual(distance([1, 2, 3], [4, 6, 3]), 5);
  });

  test("is symmetric and zero for equal points", () => {
    assert.strictEqual(distance([4, 6, 3], [1, 2, 3]), 5);
    assert.strictEqual(distance([7, 7, 7], [7, 7, 7]), 0);
  });
});
