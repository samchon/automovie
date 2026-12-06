import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { refineBracketedMotionTransferRoot } from "./refineBracketedMotionTransferRoot";

describe("refineBracketedMotionTransferRoot", () => {
  test("refines the cube root of 2 inside [1, 2] to the root tolerance", () => {
    assert.ok(Math.abs(refineBracketedMotionTransferRoot([1, 0, 0, -2], 1, 2) - Math.cbrt(2)) < 1e-14);
  });

  test("isolates the middle root of (x - 1)(x - 2)(x - 3) from its own bracket", () => {
    assert.ok(Math.abs(refineBracketedMotionTransferRoot([1, -6, 11, -6], 1.5, 2.5) - 2) < 1e-14);
  });

  test("refuses an interval that brackets no sign change", () => {
    assert.throws(() => refineBracketedMotionTransferRoot([1, 0, 1], -1, 1), /opposite signs/);
  });
});
