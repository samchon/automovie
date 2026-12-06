import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { solidSharedCurveRefuseFoot } from "./solidSharedCurveRefuseFoot";

describe("solidSharedCurveRefuseFoot", () => {
  test("refuses with exactly the given reason", () => {
    assert.deepEqual(solidSharedCurveRefuseFoot("the foot leaves its curve"), {
      success: false,
      reason: "the foot leaves its curve",
    });
  });

  test("returns a fresh record per call", () => {
    assert.notEqual(solidSharedCurveRefuseFoot("same"), solidSharedCurveRefuseFoot("same"));
  });
});
