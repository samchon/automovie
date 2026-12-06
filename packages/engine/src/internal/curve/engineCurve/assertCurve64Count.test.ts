import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { assertCurve64Count } from "./assertCurve64Count";

describe("assertCurve64Count", () => {
  test("admits a nonempty row of the expected count", () => {
    assertCurve64Count([1]);
    assertCurve64Count([1, 2, 3], 3);
  });

  test("refuses an empty row or a wrong count", () => {
    assert.throws(() => assertCurve64Count([]), /Complete dense coefficients/);
    assert.throws(() => assertCurve64Count([1, 2], 3), /Complete dense coefficients/);
  });
});
