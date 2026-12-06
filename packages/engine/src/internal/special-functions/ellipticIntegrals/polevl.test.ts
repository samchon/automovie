import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { polevl } from "./polevl";

describe("polevl", () => {
  test("evaluates from the leading coefficient", () => {
    // x^2 + 2x + 3 at x = 2.
    assert.equal(polevl(2, [1, 2, 3]), 11);
    assert.equal(polevl(-1, [4, 0, 0, 1]), -3);
  });

  test("returns a constant polynomial's coefficient anywhere", () => {
    assert.equal(polevl(1e300, [7]), 7);
  });
});
