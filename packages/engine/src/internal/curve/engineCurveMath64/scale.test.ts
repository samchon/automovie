import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { scale } from "./scale";

describe("scale", () => {
  test("scales a three-vector", () => {
    assert.deepEqual(scale([1, -2, 3], 2), [2, -4, 6]);
  });
});
