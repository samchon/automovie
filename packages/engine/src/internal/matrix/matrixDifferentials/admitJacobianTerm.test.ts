import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { admitJacobianTerm } from "./admitJacobianTerm";

describe("admitJacobianTerm", () => {
  test("returns a finite term", () => {
    assert.equal(admitJacobianTerm(-Number.MAX_VALUE), -Number.MAX_VALUE);
    assert.equal(admitJacobianTerm(0), 0);
  });

  test("refuses an overflowed term of either sign", () => {
    for (const value of [Infinity, -Infinity])
      assert.throws(
        () => admitJacobianTerm(value),
        /Mesh deformation must not overflow and must preserve local surface orientation\./,
      );
  });
});
