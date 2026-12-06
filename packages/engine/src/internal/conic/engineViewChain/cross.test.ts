import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { cross } from "./cross";

test("reads the signed parallelogram area", (): void => {
  assert.equal(cross([1, 0], [0, 1]), 1);
  assert.equal(cross([0, 1], [1, 0]), -1);
  assert.equal(cross([2, 3], [4, 6]), 0);
  assert.equal(cross([2, 3], [5, -1]), -17);
});
