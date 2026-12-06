import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { extremeScale } from "./extremeScale";

describe("extremeScale", () => {
  test("returns a positive magnitude outside [2^-511, 2^511]", () => {
    assert.equal(extremeScale(2 ** 512), 2 ** 512);
    assert.equal(extremeScale(2 ** -512), 2 ** -512);
  });

  test("returns zero inside the range, at its ends and for zero", () => {
    assert.equal(extremeScale(1), 0);
    assert.equal(extremeScale(2 ** 511), 0);
    assert.equal(extremeScale(2 ** -511), 0);
    assert.equal(extremeScale(0), 0);
  });
});
