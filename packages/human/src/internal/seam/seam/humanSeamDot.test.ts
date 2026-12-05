import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSeamDot } from "./humanSeamDot";

describe("humanSeamDot", () => {
  test("sums the componentwise products in any dimension", () => {
    assert.equal(humanSeamDot([3], [-2]), -6);
    assert.equal(humanSeamDot([1, 2], [3, 4]), 11);
    assert.equal(humanSeamDot([1, 2, 3, 4], [4, 3, 2, 1]), 20);
  });
});
