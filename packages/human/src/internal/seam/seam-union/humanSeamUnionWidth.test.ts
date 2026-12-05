import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSeamUnionWidth } from "./humanSeamUnionWidth";

describe("humanSeamUnionWidth", () => {
  test("is half the smaller of the piece's height and half extent, by magnitude", () => {
    assert.equal(humanSeamUnionWidth(3, 10), 1.5);
    assert.equal(humanSeamUnionWidth(-8, 5), 2.5);
    assert.equal(humanSeamUnionWidth(4, -1), 0.5);
  });

  test("refuses a piece with no height or no extent", () => {
    assert.throws(() => humanSeamUnionWidth(0, 10), /has no blend width/);
    assert.throws(() => humanSeamUnionWidth(3, 0), /has no blend width/);
  });
});
