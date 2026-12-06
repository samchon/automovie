import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { integrateRadialFieldCross } from "./integrateRadialFieldCross";

describe("integrateRadialFieldCross", () => {
  test("is the signed twice-area of two planar vectors", () => {
    assert.equal(integrateRadialFieldCross([2, 0], [0, 3]), 6);
    assert.equal(integrateRadialFieldCross([0, 3], [2, 0]), -6);
    assert.equal(integrateRadialFieldCross([1, 2], [2, 4]), 0);
  });
});
