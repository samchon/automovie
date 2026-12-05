import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSeamUnionBody } from "./humanSeamUnionBody";

describe("humanSeamUnionBody", () => {
  test("is the plain maximum once the two levels part by the width or more", () => {
    assert.equal(humanSeamUnionBody(5, 1, 4), 5);
    assert.equal(humanSeamUnionBody(-1, 9, 4), 9);
  });

  test("fills the crease by w k^3 / 6 above the maximum, w / 6 where the levels meet", () => {
    assert.ok(Math.abs(humanSeamUnionBody(3, 3, 6) - 4) < 1e-15);
    assert.ok(Math.abs(humanSeamUnionBody(3, 1, 4) - (3 + 1 / 12)) < 1e-15);
    for (let d: number = -3; d <= 3; d += 0.25) {
      assert.ok(humanSeamUnionBody(0, d, 2) >= Math.max(0, d));
      assert.equal(humanSeamUnionBody(0, d, 2), humanSeamUnionBody(d, 0, 2));
    }
  });
});
