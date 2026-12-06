import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareOut } from "./prepareOut";

describe("prepareOut", () => {
  test("clamps its input and reads 1 - (1 - u)³, 37/64 at a quarter", () => {
    assert.deepEqual([-1, 0, 0.25, 0.5, 1, 2].map(prepareOut()), [0, 0, 37 / 64, 7 / 8, 1, 1]);
  });
});
