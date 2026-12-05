import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSeamDefect } from "./humanSeamDefect";

describe("humanSeamDefect", () => {
  test("is the parent's offset from the child along the normal", () => {
    assert.equal(humanSeamDefect([0, 0, 1], [5, 6, 7], [1, 2, 3]), 4);
    assert.equal(humanSeamDefect([0.6, 0.8, 0], [0, 0, 0], [3, 4, 9]), -5);
    // An offset within the tangent plane is no defect.
    assert.equal(humanSeamDefect([0, 0, 1], [9, -3, 2], [1, 1, 2]), 0);
  });
});
