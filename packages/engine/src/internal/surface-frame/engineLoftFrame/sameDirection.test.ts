import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { sameDirection } from "./sameDirection";

test("accepts a summed component difference below 1e-12 only", () => {
  assert.equal(sameDirection([1, 0, 0], [1, 0, 0]), true);
  assert.equal(sameDirection([1, 0, 0], [1, 4e-13, -4e-13]), true);
  // The bound is strict: a difference of exactly 1e-12 differs.
  assert.equal(sameDirection([0, 0, 1], [0, 1e-12, 1]), false);
  assert.equal(sameDirection([1, 0, 0], [0, 1, 0]), false);
});
