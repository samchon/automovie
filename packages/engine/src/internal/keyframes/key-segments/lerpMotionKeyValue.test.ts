import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { lerpMotionKeyValue } from "./lerpMotionKeyValue";

describe("lerpMotionKeyValue", () => {
  test("interpolates values of one sign by their difference", () => {
    assert.equal(lerpMotionKeyValue(2, 6, 0.25), 3);
    assert.equal(lerpMotionKeyValue(-2, -6, 0.5), -4);
  });

  test("weights values of opposite signs, exact at both ends and free of overflow", () => {
    assert.equal(lerpMotionKeyValue(-1e16, 1, 1), 1);
    assert.equal(lerpMotionKeyValue(-1e16, 1, 0), -1e16);
    assert.equal(lerpMotionKeyValue(Number.MAX_VALUE, -Number.MAX_VALUE, 0.5), 0);
  });
});
