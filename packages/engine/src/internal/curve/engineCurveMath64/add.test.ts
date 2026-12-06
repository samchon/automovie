import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { add } from "./add";

describe("add", () => {
  test("adds two three-vectors component by component", () => {
    assert.deepEqual(add([1, 2, 3], [0.5, -2, 4]), [1.5, 0, 7]);
  });
});
